import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'GROUP_CREATED',
        'MEMBER_INVITED',
        'MEMBER_ADDED',
        'EXPENSE_ADDED',
        'EXPENSE_DELETED',
        'SETTLEMENT_RECORDED',
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Fast lookup for a group's timeline sorted newest-first
activitySchema.index({ group: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
