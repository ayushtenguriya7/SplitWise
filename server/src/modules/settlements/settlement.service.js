import mongoose from 'mongoose';
import { Settlement } from './settlement.model.js';
import { Membership } from '../groups/membership.model.js';
import { AppError } from '../../utils/AppError.js';
import { formatRupees } from '../../utils/money.js';
import { logActivity } from '../activity/activity.service.js';
import { invalidateGroupBalanceCache } from '../balances/balance.service.js';
import { enqueueEmailJob } from '../../queues/email.queue.js';
import { emitGroupUpdate } from '../../config/socket.js';

export async function createSettlement(groupId, userId, data, idempotencyKey) {
  const { from, to, amountPaise } = data;

  if (from === to) {
    throw new AppError(400, 'Payer and recipient cannot be the same person', 'SAME_USER');
  }

  // Only the person receiving the money can confirm and record the payment
  if (userId !== to) {
    throw new AppError(
      403,
      'Only the recipient who received the payment can mark it as paid',
      'NOT_RECIPIENT'
    );
  }

  // 1. Idempotency Check: If key is passed, check if already processed
  if (idempotencyKey) {
    const existing = await Settlement.findOne({ idempotencyKey })
      .populate('from', 'name email')
      .populate('to', 'name email');
    if (existing) {
      const samePayload =
        existing.group.toString() === groupId &&
        existing.from._id.toString() === from &&
        existing.to._id.toString() === to &&
        existing.amountPaise === amountPaise;

      if (!samePayload) {
        throw new AppError(
          409,
          'Idempotency-Key was already used for a different payment',
          'IDEMPOTENCY_KEY_REUSED'
        );
      }
      return { settlement: existing, isDuplicate: true };
    }
  }

  // 2. Validate that both from and to are active group members
  const memberCount = await Membership.countDocuments({
    group: groupId,
    user: { $in: [from, to] },
    status: { $ne: 'pending' },
  });

  if (memberCount !== 2) {
    throw new AppError(400, 'Both parties must be members of the group', 'INVALID_MEMBERS');
  }

  // 3. Create the settlement
  try {
    const settlement = await Settlement.create({
      group: groupId,
      from,
      to,
      amountPaise,
      idempotencyKey: idempotencyKey || null,
      createdBy: userId,
    });

    const populated = await Settlement.findById(settlement._id)
      .populate('from', 'name email')
      .populate('to', 'name email');

    await invalidateGroupBalanceCache(groupId);

    await logActivity({
      groupId,
      actorId: userId,
      type: 'SETTLEMENT_RECORDED',
      message: `recorded ${populated.from.name} paid ${populated.to.name} (${formatRupees(amountPaise)})`,
      details: {
        settlementId: settlement._id.toString(),
        from: populated.from._id.toString(),
        to: populated.to._id.toString(),
        amountPaise,
      },
    });

    emitGroupUpdate(groupId, 'SETTLEMENT_RECORDED');

    await enqueueEmailJob('SETTLEMENT_RECORDED', {
      groupId,
      fromId: populated.from._id.toString(),
      toId: populated.to._id.toString(),
      amountPaise,
    });

    return { settlement: populated, isDuplicate: false };
  } catch (error) {
    // Catch unique index violation on idempotencyKey (race condition)
    if (error.code === 11000 && idempotencyKey) {
      const existing = await Settlement.findOne({ idempotencyKey })
        .populate('from', 'name email')
        .populate('to', 'name email');
      if (existing) {
        return { settlement: existing, isDuplicate: true };
      }
    }
    throw error;
  }
}

export async function listSettlements(groupId) {
  const settlements = await Settlement.find({ group: groupId })
    .populate('from', 'name email')
    .populate('to', 'name email')
    .sort({ createdAt: -1 });

  return settlements;
}
