import { z } from 'zod';
import { isValidCalendarDate } from '../utils/dateUtils.js';

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Must be a valid Mongo ObjectId');
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must use YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Must be a real calendar date')
  .refine((date) => {
    const year = Number(date.slice(0, 4));
    return year >= 2000 && year <= 2100;
  }, 'Year must be between 2000 and 2100');

export const todayQuerySchema = z
  .object({
    date: dateSchema.optional(),
  })
  .strict();

export const upsertHabitLogBodySchema = z
  .object({
    habitId: objectIdSchema,
    date: dateSchema,
    status: z.enum(['done', 'missed', 'frozen']),
    note: z.string().trim().max(200).optional(),
  })
  .strict();

export const deleteHabitLogQuerySchema = z
  .object({
    habitId: objectIdSchema,
    date: dateSchema,
  })
  .strict();
