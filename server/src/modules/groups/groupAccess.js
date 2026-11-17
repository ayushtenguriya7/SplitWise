import mongoose from 'mongoose';
import { Membership } from './membership.model.js';
import { AppError } from '../../utils/AppError.js';

export async function requireGroupMember(req, res, next) {
  const { groupId } = req.params;

  if (!mongoose.isValidObjectId(groupId)) {
    throw new AppError(404, 'Group not found', 'GROUP_NOT_FOUND');
  }

  const membership = await Membership.findOne({
    group: groupId,
    user: req.user.id,
    status: { $ne: 'pending' },
  });

  if (!membership) {
    throw new AppError(404, 'Group not found', 'GROUP_NOT_FOUND');
  }

  req.membership = membership;
  next();
}

export function requireGroupAdmin(req, res, next) {
  if (req.membership.role !== 'admin') {
    throw new AppError(403, 'Only the group admin can do this', 'NOT_ADMIN');
  }
  next();
}