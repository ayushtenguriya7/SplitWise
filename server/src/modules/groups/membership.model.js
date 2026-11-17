import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
    status: { type: String, enum: ['accepted', 'pending'], default: 'accepted' },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

membershipSchema.index({ group: 1, user: 1 }, { unique: true });
membershipSchema.index({ user: 1, status: 1 });

export const Membership = mongoose.model('Membership', membershipSchema);