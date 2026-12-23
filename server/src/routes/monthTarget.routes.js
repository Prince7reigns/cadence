import { Router } from 'express';
import { upsertMonthlyTarget } from '../controllers/monthTarget.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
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
  }),
  upsertMonthlyTarget
);

export default router;
