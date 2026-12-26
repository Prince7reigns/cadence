import { z } from 'zod';
import { isValidCalendarDate } from '../utils/dateUtils.js';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must use YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Must be a real calendar date')
  .refine((date) => {
    const year = Number(date.slice(0, 4));
    return year >= 2000 && year <= 2100;
  }, 'Year must be between 2000 and 2100');

export const yearParamsSchema = z
  .object({
    year: z.coerce.number().int().min(2000).max(2100),
  })
  .strict();

export const yearQuerySchema = z
  .object({
    date: dateSchema.optional(),
  })
  .strict();

export const yearBodySchema = z.object({}).strict().optional().default({});
