import { z } from 'zod';
import { isValidCalendarDate } from '../utils/dateUtils.js';
import { paginationQueryFields } from '../utils/pagination.js';

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must use YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Must be a real calendar date')
  .refine((date) => {
    const year = Number(date.slice(0, 4));
    return year >= 2000 && year <= 2100;
  }, 'Year must be between 2000 and 2100');

const yearSchema = z.coerce.number().int().min(2000).max(2100);
const monthSchema = z.coerce.number().int().min(1).max(12);
const urgeIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Must be a valid Mongo ObjectId');

export const createUrgeBodySchema = z
  .object({
    date: dateSchema.optional(),
    category: z.enum([
      'social_media',
      'gaming',
      'procrastination',
      'junk_food',
      'shopping',
      'other',
    ]),
    intensity: z.number().int().min(1).max(5),
    outcome: z.enum(['resisted', 'delayed', 'acted']),
    trigger: z.string().trim().max(120).optional().default(''),
    note: z.string().trim().max(280).optional().default(''),
  })
  .strict();

export const listUrgesQuerySchema = z
  .object({
    date: dateSchema.optional(),
    year: yearSchema.optional(),
    month: monthSchema.optional(),
    ...paginationQueryFields({ defaultLimit: 10, maxLimit: 50 }),
  })
  .strict()
  .superRefine((query, context) => {
    if (query.date && (query.year !== undefined || query.month !== undefined)) {
      context.addIssue({
        code: 'custom',
        path: ['date'],
        message: 'date cannot be combined with year or month',
      });
    }
    if ((query.year === undefined) !== (query.month === undefined)) {
      context.addIssue({
        code: 'custom',
        path: [query.year === undefined ? 'year' : 'month'],
        message: 'year and month must be provided together',
      });
    }
  });

export const urgeIdParamsSchema = z
  .object({ id: urgeIdSchema })
  .strict();
