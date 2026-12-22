import { z } from 'zod';

function isValidTimeZone(timezone) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .email('Must be a valid email address');

export const registerSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
    email: emailSchema,
    password: z.string().min(8).max(72),
    timezone: z
      .string()
      .trim()
      .refine(isValidTimeZone, 'Must be a valid IANA timezone')
      .optional()
      .default('Asia/Kolkata'),
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(72),
  })
  .strict();
