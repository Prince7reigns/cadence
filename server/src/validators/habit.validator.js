import { z } from 'zod';
import { isValidCalendarDate } from '../utils/dateUtils.js';

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Must be a valid Mongo ObjectId');
const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must use YYYY-MM-DD format')
  .refine(isValidCalendarDate, 'Must be a real calendar date');
const scheduledDaysSchema = z
  .array(z.number().int().min(0).max(6))
  .refine((days) => new Set(days).size === days.length, 'Days must be unique');
const frequencyTypeSchema = z.enum(['daily', 'weekdays', 'weekly_target']);

function addScheduleIssues(value, context) {
  const scheduledDays = value.scheduledDays || [];
  const weeklyTarget = value.weeklyTarget ?? null;

  if (value.frequencyType === 'weekdays' && scheduledDays.length === 0) {
    context.addIssue({
      code: 'custom',
      path: ['scheduledDays'],
      message: 'At least one scheduled day is required for weekdays',
    });
  }
  if (value.frequencyType !== 'weekdays' && scheduledDays.length > 0) {
    context.addIssue({
      code: 'custom',
      path: ['scheduledDays'],
      message: 'scheduledDays must be empty unless frequencyType is weekdays',
    });
  }
  if (value.frequencyType === 'weekly_target' && weeklyTarget === null) {
    context.addIssue({
      code: 'custom',
      path: ['weeklyTarget'],
      message: 'weeklyTarget is required for weekly_target',
    });
  }
  if (value.frequencyType !== 'weekly_target' && weeklyTarget !== null) {
    context.addIssue({
      code: 'custom',
      path: ['weeklyTarget'],
      message: 'weeklyTarget must be null unless frequencyType is weekly_target',
    });
  }
}

const createHabitBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(280).optional().default(''),
    category: z
      .enum(['health', 'focus', 'learning', 'build', 'mind', 'general'])
      .optional()
      .default('general'),
    frequencyType: frequencyTypeSchema,
    scheduledDays: scheduledDaysSchema.optional().default([]),
    weeklyTarget: z.number().int().min(1).max(7).nullable().optional(),
    isUncomfortable: z.boolean().optional().default(false),
    monthlyFreezeLimit: z.number().int().min(0).max(5).optional().default(2),
    startDate: calendarDateSchema.optional(),
  })
  .strict()
  .superRefine(addScheduleIssues);

const updateHabitBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(280).optional(),
    category: z
      .enum(['health', 'focus', 'learning', 'build', 'mind', 'general'])
      .optional(),
    frequencyType: frequencyTypeSchema.optional(),
    scheduledDays: scheduledDaysSchema.optional(),
    weeklyTarget: z.number().int().min(1).max(7).nullable().optional(),
    isUncomfortable: z.boolean().optional(),
    monthlyFreezeLimit: z.number().int().min(0).max(5).optional(),
    order: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required',
  });

export const listHabitsQuerySchema = z
  .object({
    includeArchived: z.enum(['true', 'false']).optional().default('false'),
  })
  .strict();

export const createHabitSchema = createHabitBodySchema;
export const updateHabitSchema = updateHabitBodySchema;
export const habitIdParamsSchema = z
  .object({ id: objectIdSchema })
  .strict();
export const archiveHabitBodySchema = z
  .object({ date: calendarDateSchema.optional() })
  .strict();
export const monthlyTargetParamsSchema = z
  .object({
    year: z.coerce.number().int().min(2000).max(2100),
    month: z.coerce.number().int().min(1).max(12),
    habitId: objectIdSchema,
  })
  .strict();
export const monthlyTargetBodySchema = z
  .object({
    targetCount: z.number().int().min(0).max(31),
  })
  .strict();
