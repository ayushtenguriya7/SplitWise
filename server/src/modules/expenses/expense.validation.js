import { z } from 'zod';

const participantSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  amountPaise: z.number().int().positive().optional(),
  percent: z.number().positive().optional(),
});

export const createExpenseSchema = z.object({
  description: z.string().trim().min(1, 'Description is required').max(100),
  amountPaise: z.number().int().positive('Amount must be positive in paise'),
  splitType: z.enum(['equal', 'exact', 'percent']),
  paidBy: z.string().min(1, 'PaidBy user ID is required'),
  participants: z.array(participantSchema).min(1, 'At least one participant is required'),
});
