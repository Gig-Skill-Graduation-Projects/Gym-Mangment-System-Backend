import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(72),
});

export const newPasswordSchema = z
  .string()
  .min(8, 'At least 8 characters')
  .max(72)
  .regex(/[A-Z]/, 'At least one uppercase letter')
  .regex(/[a-z]/, 'At least one lowercase letter')
  .regex(/\d/, 'At least one number');

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(72), newPassword: newPasswordSchema })
  .refine((d) => d.currentPassword !== d.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different',
  });
