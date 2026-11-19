import mongoose from 'mongoose';
import { Expense } from './expense.model.js';
import { Group } from '../groups/group.model.js';
import { Membership } from '../groups/membership.model.js';
import { calculateSplits } from './splits/index.js';
import { AppError } from '../../utils/AppError.js';
import { formatRupees } from '../../utils/money.js';
import { logActivity } from '../activity/activity.service.js';
import { invalidateGroupBalanceCache } from '../balances/balance.service.js';
import { enqueueEmailJob } from '../../queues/email.queue.js';
import { emitGroupUpdate } from '../../config/socket.js';

export async function createExpense(groupId, userId, data) {
  const { description, amountPaise, splitType, paidBy, participants } = data;

  // 1. Verify that paidBy is an active member of the group
  const paidByMember = await Membership.findOne({
    group: groupId,
    user: paidBy,
    status: { $ne: 'pending' },
  });
  if (!paidByMember) {
    throw new AppError(400, 'Payer must be an active member of this group', 'INVALID_PAYER');
  }

  // 2. Verify all participants are active members of the group
  const participantIds = participants.map((p) => p.userId);
  const memberCount = await Membership.countDocuments({
    group: groupId,
    user: { $in: participantIds },
    status: { $ne: 'pending' },
  });

  if (memberCount !== new Set(participantIds).size) {
    throw new AppError(400, 'All participants must be active members of this group', 'INVALID_PARTICIPANTS');
  }

  // 3. Atomically increment group's expenseSequence for a race-free rotating split seed
  const updatedGroup = await Group.findByIdAndUpdate(
    groupId,
    { $inc: { expenseSequence: 1 } },
    { returnDocument: 'before' }
  );
  const seed = updatedGroup?.expenseSequence ?? 0;

  // 4. Calculate exact paise shares using pure splitting logic
  const calculatedSplits = calculateSplits({
    type: splitType,
    totalPaise: amountPaise,
    participants,
    seed,
  });

  // 5. Persist expense
  const expense = await Expense.create({
    group: groupId,
    description,
    amountPaise,
    splitType,
    paidBy,
    splits: calculatedSplits.map((s) => ({
      userId: s.userId,
      sharePaise: s.sharePaise,
    })),
    createdBy: userId,
  });

  await invalidateGroupBalanceCache(groupId);

  await logActivity({
    groupId,
    actorId: userId,
    type: 'EXPENSE_ADDED',
    message: `added "${description}" (${formatRupees(amountPaise)})`,
    details: { expenseId: expense._id.toString(), amountPaise, splitType },
  });

  emitGroupUpdate(groupId, 'EXPENSE_ADDED');

  await enqueueEmailJob('EXPENSE_ADDED', {
    groupId,
    actorId: userId,
    description,
    amountPaise,
    paidById: paidBy,
    splits: calculatedSplits.map((s) => ({
      userId: s.userId,
      sharePaise: s.sharePaise,
    })),
  });

  return expense;
}

export async function listExpenses(groupId) {
  const expenses = await Expense.find({ group: groupId, deletedAt: null })
    .populate('paidBy', 'name email')
    .populate('splits.userId', 'name email')
    .sort({ createdAt: -1 });

  return expenses;
}

export async function softDeleteExpense(groupId, expenseId, userId, userRole) {
  if (!mongoose.isValidObjectId(expenseId)) {
    throw new AppError(404, 'Expense not found', 'EXPENSE_NOT_FOUND');
  }

  const expense = await Expense.findOne({ _id: expenseId, group: groupId, deletedAt: null });
  if (!expense) {
    throw new AppError(404, 'Expense not found', 'EXPENSE_NOT_FOUND');
  }

  // Only the creator of the expense or group admin can delete it
  const isCreator = expense.createdBy.toString() === userId;
  const isAdmin = userRole === 'admin';

  if (!isCreator && !isAdmin) {
    throw new AppError(403, 'Only the expense creator or group admin can delete this expense', 'FORBIDDEN');
  }

  expense.deletedAt = new Date();
  await expense.save();

  await invalidateGroupBalanceCache(groupId);

  await logActivity({
    groupId,
    actorId: userId,
    type: 'EXPENSE_DELETED',
    message: `deleted "${expense.description}" (${formatRupees(expense.amountPaise)})`,
    details: { expenseId: expense._id.toString(), amountPaise: expense.amountPaise },
  });

  emitGroupUpdate(groupId, 'EXPENSE_DELETED');

  return { message: 'Expense deleted successfully', id: expense._id };
}
