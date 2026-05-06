import { z } from 'zod';

export const UpdateUserSchema = z
  .object({
    fullName: z.string().min(2).max(100).optional(),
    number: z.string().min(10).max(20).optional(),
  })
  .refine((data) => data.fullName !== undefined || data.number !== undefined, {
    message: 'At least one field (fullName or number) must be provided',
  });

export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;
