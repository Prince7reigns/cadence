import { Router } from 'express';
import {
  deleteMonthlyTarget,
  upsertMonthlyTarget,
} from '../controllers/monthTarget.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  emptyBodySchema,
  emptyQuerySchema,
} from '../validators/month.validator.js';
import {
  monthlyTargetBodySchema,
  monthlyTargetParamsSchema,
} from '../validators/habit.validator.js';

const router = Router();

router.use(auth);
router.put(
  '/:year/:month/targets/:habitId',
  validate({
    params: monthlyTargetParamsSchema,
    body: monthlyTargetBodySchema,
    query: emptyQuerySchema,
  }),
  upsertMonthlyTarget
);
router.delete(
  '/:year/:month/targets/:habitId',
  validate({
    params: monthlyTargetParamsSchema,
    body: emptyBodySchema,
    query: emptyQuerySchema,
  }),
  deleteMonthlyTarget
);

export default router;
