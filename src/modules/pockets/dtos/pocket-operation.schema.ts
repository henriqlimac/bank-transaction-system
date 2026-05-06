import { z } from 'zod';

export const PocketOperationSchema = z.object({
  amount: z.number().positive(),
});

export type PocketOperationDto = z.infer<typeof PocketOperationSchema>;
