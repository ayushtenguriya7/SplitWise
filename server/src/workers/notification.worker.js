import { Worker } from 'bullmq';
import { createBullMqConnection } from '../config/redis.js';
import { Group } from '../modules/groups/group.model.js';
import { User } from '../modules/auth/user.model.js';
import { sendMail } from '../services/mailer.js';
import { formatRupees } from '../utils/money.js';

let worker = null;

async function handleExpenseAdded(data) {
  const { groupId, actorId, description, amountPaise, paidById, splits } = data;

  const [group, paidByUser] = await Promise.all([
    Group.findById(groupId).lean(),
    User.findById(paidById).select('name email').lean(),
  ]);

  if (!group || !paidByUser) return;

  const userIds = splits.map((s) => s.userId).filter((id) => id !== actorId);
  if (userIds.length === 0) return;

  const users = await User.find({ _id: { $in: userIds } }).select('name email').lean();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  for (const split of splits) {
    const recipient = userMap.get(split.userId);
    if (!recipient) continue;

    const shareText = formatRupees(split.sharePaise);
    const totalText = formatRupees(amountPaise);

    await sendMail({
      to: recipient.email,
      subject: `[${group.name}] New expense: ${description}`,
      text: `Hi ${recipient.name}, ${paidByUser.name} added "${description}" for ${totalText}. Your share is ${shareText}.`,
      html: `<p>Hi <strong>${recipient.name}</strong>,</p>
             <p><strong>${paidByUser.name}</strong> added <strong>${description}</strong> (${totalText}) in <em>${group.name}</em>.</p>
             <p>Your share: <strong>${shareText}</strong>.</p>`,
    });
  }
}

async function handleSettlementRecorded(data) {
  const { groupId, fromId, toId, amountPaise } = data;

  const [group, fromUser, toUser] = await Promise.all([
    Group.findById(groupId).lean(),
    User.findById(fromId).select('name email').lean(),
    User.findById(toId).select('name email').lean(),
  ]);

  if (!group || !fromUser || !toUser) return;

  const amountText = formatRupees(amountPaise);

  await sendMail({
    to: toUser.email,
    subject: `[${group.name}] Payment received: ${amountText}`,
    text: `Hi ${toUser.name}, ${fromUser.name} recorded a payment of ${amountText} to you in "${group.name}".`,
    html: `<p>Hi <strong>${toUser.name}</strong>,</p>
           <p><strong>${fromUser.name}</strong> recorded a payment of <strong>${amountText}</strong> to you in <em>${group.name}</em>.</p>`,
  });
}

async function handleGroupInvite(data) {
  const { groupId, actorId, inviteeId } = data;

  const [group, inviter, invitee] = await Promise.all([
    Group.findById(groupId).lean(),
    User.findById(actorId).select('name email').lean(),
    User.findById(inviteeId).select('name email').lean(),
  ]);

  if (!group || !inviter || !invitee) return;

  await sendMail({
    to: invitee.email,
    subject: `[${group.name}] You're invited by ${inviter.name}`,
    text: `Hi ${invitee.name}, ${inviter.name} invited you to join "${group.name}" on Splitwise. Log in to accept or decline the invite.`,
    html: `<p>Hi <strong>${invitee.name}</strong>,</p>
           <p><strong>${inviter.name}</strong> invited you to join <em>${group.name}</em> on Splitwise.</p>
           <p>Open your Dashboard to accept or decline the invitation.</p>`,
  });
}

export function startNotificationWorker() {
  if (worker) return worker;

  worker = new Worker(
    'email-notifications',
    async (job) => {
      if (job.name === 'EXPENSE_ADDED') {
        await handleExpenseAdded(job.data);
      } else if (job.name === 'SETTLEMENT_RECORDED') {
        await handleSettlementRecorded(job.data);
      } else if (job.name === 'GROUP_INVITE') {
        await handleGroupInvite(job.data);
      }
    },
    {
      connection: createBullMqConnection(),
      concurrency: 5,
    }
  );

  worker.on('completed', (job) => {
    console.log(`[Worker] Completed email job ${job.name} (#${job.id})`);
  });

  worker.on('failed', (job, err) => {
    console.warn(`[Worker] Job ${job?.name} failed: ${err.message}`);
  });

  console.log('BullMQ notification worker started');
  return worker;
}
