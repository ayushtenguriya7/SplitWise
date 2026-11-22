import { z } from 'zod';

export const createSettlementSchema = z.object({
  from: z.string().min(1, 'From user ID is required'),
  to: z.string().min(1, 'To user ID is required'),
  amountPaise: z.number().int().positive('Amount must be positive in paise'),
});
