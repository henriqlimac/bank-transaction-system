import { z } from 'zod';

export const CreateTransferSchema = z.object({
  receiverAccountNumber: z.string().min(1),
  amount: z.number().positive(),
  description: z.string().optional(),
});

export type CreateTransferDto = z.infer<typeof CreateTransferSchema>;
