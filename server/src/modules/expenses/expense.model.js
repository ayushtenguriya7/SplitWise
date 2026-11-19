import mongoose from 'mongoose';

const splitShareSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sharePaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    description: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    amountPaise: { type: Number, required: true, min: 1 },
    splitType: { type: String, enum: ['equal', 'exact', 'percent'], required: true },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    splits: [splitShareSchema],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

// Compound index for group expenses listing sorted by recency
expenseSchema.index({ group: 1, deletedAt: 1, createdAt: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
