import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z.string().trim().min(2).max(60),
});

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});