import { z } from 'zod';

const goalIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Must be a valid Mongo ObjectId');
const yearSchema = z.coerce.number().int().min(2000).max(2100);
const monthSchema = z.coerce.number().int().min(1).max(12);
const goalStatusSchema = z.enum(['active', 'done', 'dropped']);

export const createMonthlyGoalBodySchema = z
  .object({
    year: yearSchema,
    month: monthSchema,
    title: z.string().trim().min(1).max(120),
    targetValue: z.number().min(0).nullable().optional().default(null),
    currentValue: z.number().min(0).optional().default(0),
    unit: z.string().trim().max(24).optional().default(''),
    status: goalStatusSchema.optional().default('active'),
    order: z.number().int().min(0).optional().default(0),
  })
  .strict();

export const updateMonthlyGoalBodySchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    targetValue: z.number().min(0).nullable().optional(),
    currentValue: z.number().min(0).optional(),
    unit: z.string().trim().max(24).optional(),
    status: goalStatusSchema.optional(),
    order: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const monthlyGoalIdParamsSchema = z
  .object({ id: goalIdSchema })
  .strict();
