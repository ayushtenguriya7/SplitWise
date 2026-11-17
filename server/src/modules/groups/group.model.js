import mongoose from 'mongoose';

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Atomic counter used as rotating seed for fair equal-split remainder distribution
    expenseSequence: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Group = mongoose.model('Group', groupSchema);