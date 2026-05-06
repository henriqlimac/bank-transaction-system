import { z } from 'zod';

export const RegisterSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  number: z.string().min(10).max(20),
  password: z.string().min(6),
});

export type RegisterDto = z.infer<typeof RegisterSchema>;
