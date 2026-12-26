import { z } from 'zod';
import { isValidCalendarDate } from '../utils/dateUtils.js';
import { paginationQueryFields } from '../utils/pagination.js';

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Must be a valid Mongo ObjectId');

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must use YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Must be a real calendar date');

const effortWeightSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);

export const revisionIdParamsSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

export const listRevisionsQuerySchema = z
  .object({
    filter: z
      .enum(['due', 'upcoming', 'mastered', 'all'])
      .optional()
      .default('due'),
    subject: z.string().trim().max(40).optional(),
    includeArchived: z.enum(['true', 'false']).optional().default('false'),
    date: calendarDateSchema.optional(),
    ...paginationQueryFields({ defaultLimit: 12, maxLimit: 50 }),
  })
  .strict();

export const createRevisionBodySchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    prompt: z.string().trim().min(1).max(1000),
    answer: z.string().trim().min(1).max(2000),
    subject: z.string().trim().min(1).max(40).optional().default('general'),
    effortWeight: effortWeightSchema.optional().default(2),
    date: calendarDateSchema.optional(),
  })
  .strict();

export const updateRevisionBodySchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    prompt: z.string().trim().min(1).max(1000).optional(),
    answer: z.string().trim().min(1).max(2000).optional(),
    subject: z.string().trim().min(1).max(40).optional(),
    effortWeight: effortWeightSchema.optional(),
    nextReviewDate: calendarDateSchema.nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const reviewRevisionBodySchema = z
  .object({
    note: z.string().trim().min(1).max(500),
    passed: z.boolean().optional().default(true),
    date: calendarDateSchema.optional(),
  })
  .strict();

export const exportQuerySchema = z
  .object({
    format: z.enum(['json', 'csv']).optional().default('json'),
    date: calendarDateSchema.optional(),
  })
  .strict();
