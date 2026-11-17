import mongoose from 'mongoose';
import { Group } from './group.model.js';
import { Membership } from './membership.model.js';
import { User } from '../auth/user.model.js';
import { AppError } from '../../utils/AppError.js';
import { logActivity } from '../activity/activity.service.js';
import { invalidateGroupBalanceCache } from '../balances/balance.service.js';
import { emitGroupUpdate } from '../../config/socket.js';
import { enqueueEmailJob } from '../../queues/email.queue.js';

export async function createGroup(userId, { name }) {
  const session = await mongoose.startSession();
  let group;

  try {
    await session.withTransaction(async () => {
      [group] = await Group.create([{ name, createdBy: userId }], { session });
      await Membership.create(
        [{ group: group._id, user: userId, role: 'admin', status: 'accepted' }],
        { session }
      );
      await logActivity(
        {
          groupId: group._id,
          actorId: userId,
          type: 'GROUP_CREATED',
          message: `created group "${name}"`,
        },
        session
      );
    });
  } finally {
    await session.endSession();
  }

  return { id: group._id.toString(), name: group.name, role: 'admin' };
}

export async function listMyGroups(userId) {
  const memberships = await Membership.find({ user: userId, status: { $ne: 'pending' } })
    .populate('group')
    .sort({ createdAt: -1 });

  return memberships
    .filter((m) => m.group)
    .map((m) => ({
      id: m.group._id.toString(),
      name: m.group.name,
      role: m.role,
    }));
}

export async function getGroupDetails(groupId) {
  const group = await Group.findById(groupId);
  const memberships = await Membership.find({ group: groupId }).populate('user', 'name email');

  const members = [];
  const pendingInvites = [];

  for (const m of memberships) {
    const entry = {
      id: m.user._id.toString(),
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      status: m.status ?? 'accepted',
    };
    if (m.status === 'pending') {
      pendingInvites.push(entry);
    } else {
      members.push(entry);
    }
  }

  return {
    id: group._id.toString(),
    name: group.name,
    members,
    pendingInvites,
  };
}

export async function addMember(groupId, actorId, { email }) {
  const user = await User.findOne({ email });

  if (!user) {
    throw new AppError(404, 'No registered user with this email', 'USER_NOT_FOUND');
  }

  const existing = await Membership.findOne({ group: groupId, user: user._id });
  if (existing) {
    if (existing.status === 'pending') {
      throw new AppError(409, 'An invite has already been sent to this person', 'INVITE_EXISTS');
    }
    throw new AppError(409, 'This person is already in the group', 'ALREADY_MEMBER');
  }

  await Membership.create({
    group: groupId,
    user: user._id,
    role: 'member',
    status: 'pending',
    invitedBy: actorId,
  });

  await logActivity({
    groupId,
    actorId,
    type: 'MEMBER_INVITED',
    message: `invited ${user.name} to the group`,
    details: { memberId: user._id.toString(), memberName: user.name },
  });

  await enqueueEmailJob('GROUP_INVITE', {
    groupId,
    actorId,
    inviteeId: user._id.toString(),
  });

  emitGroupUpdate(groupId, 'MEMBER_INVITED');

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: 'member',
    status: 'pending',
  };
}

export async function listMyInvites(userId) {
  const invites = await Membership.find({ user: userId, status: 'pending' })
    .populate('group', 'name')
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 });

  return invites
    .filter((i) => i.group)
    .map((i) => ({
      groupId: i.group._id.toString(),
      groupName: i.group.name,
      invitedBy: i.invitedBy
        ? { id: i.invitedBy._id.toString(), name: i.invitedBy.name, email: i.invitedBy.email }
        : null,
      invitedAt: i.createdAt,
    }));
}

export async function acceptInvite(groupId, userId) {
  if (!mongoose.isValidObjectId(groupId)) {
    throw new AppError(404, 'Invite not found', 'INVITE_NOT_FOUND');
  }

  const membership = await Membership.findOneAndUpdate(
    { group: groupId, user: userId, status: 'pending' },
    { $set: { status: 'accepted' } },
    { returnDocument: 'after' }
  ).populate('group', 'name');

  if (!membership || !membership.group) {
    throw new AppError(404, 'Pending invite not found', 'INVITE_NOT_FOUND');
  }

  await invalidateGroupBalanceCache(groupId);

  await logActivity({
    groupId,
    actorId: userId,
    type: 'MEMBER_ADDED',
    message: 'accepted the invite and joined the group',
  });

  emitGroupUpdate(groupId, 'MEMBER_ADDED');

  return {
    id: membership.group._id.toString(),
    name: membership.group.name,
    role: membership.role,
  };
}

export async function declineInvite(groupId, userId) {
  if (!mongoose.isValidObjectId(groupId)) {
    throw new AppError(404, 'Invite not found', 'INVITE_NOT_FOUND');
  }

  const deleted = await Membership.findOneAndDelete({
    group: groupId,
    user: userId,
    status: 'pending',
  });

  if (!deleted) {
    throw new AppError(404, 'Pending invite not found', 'INVITE_NOT_FOUND');
  }

  emitGroupUpdate(groupId, 'INVITE_DECLINED');
  return { message: 'Invite declined' };
}