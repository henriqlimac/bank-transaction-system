import { z } from 'zod';

export const CreatePocketSchema = z.object({
  name: z.string().min(1).max(100),
  goal: z.number().positive().optional(),
});

export type CreatePocketDto = z.infer<typeof CreatePocketSchema>;
