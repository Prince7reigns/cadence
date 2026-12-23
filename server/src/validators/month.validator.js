import { z } from 'zod';

export const emptyBodySchema = z.object({}).strict().optional().default({});
export const emptyQuerySchema = z.object({}).strict();
export const emptyParamsSchema = z.object({}).strict();

export const monthParamsSchema = z
  .object({
    year: z.coerce.number().int().min(2000).max(2100),
    month: z.coerce.number().int().min(1).max(12),
  })
  .strict();
