import 'dotenv/config';
import { z } from 'zod';

function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function parseClientOrigins(raw) {
  const origins = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (origins.length === 0) return null;
  for (const origin of origins) {
    try {
      new URL(origin);
    } catch {
      return null;
    }
  }
  return origins;
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: z.string().trim().default(''),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CLIENT_URL: z
    .string()
    .trim()
    .default('http://localhost:5173')
    .refine((val) => parseClientOrigins(val) !== null, 'CLIENT_URL must contain valid URL(s)'),
  DEFAULT_TIMEZONE: z
    .string()
    .trim()
    .default('Asia/Kolkata')
    .refine(isValidTimeZone, 'DEFAULT_TIMEZONE must be a valid IANA timezone'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment configuration:\n${formatted}`);
  process.exit(1);
}

const allowedOrigins = parseClientOrigins(parsed.data.CLIENT_URL) || ['http://localhost:5173'];

export const env = Object.freeze({
  ...parsed.data,
  ALLOWED_ORIGINS: Object.freeze(allowedOrigins),
});
