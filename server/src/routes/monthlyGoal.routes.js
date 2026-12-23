import { Router } from 'express';
import {
  createGoal,
  deleteGoal,
  updateGoal,
} from '../controllers/monthlyGoal.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  emptyBodySchema,
  emptyParamsSchema,
  emptyQuerySchema,
} from '../validators/month.validator.js';
import {
  createMonthlyGoalBodySchema,
  monthlyGoalIdParamsSchema,
  updateMonthlyGoalBodySchema,
} from '../validators/monthlyGoal.validator.js';

const router = Router();

router.use(auth);
router.post(
  '/',
  validate({
    params: emptyParamsSchema,
    body: createMonthlyGoalBodySchema,
    query: emptyQuerySchema,
  }),
  createGoal
);
router.patch(
  '/:id',
  validate({
    params: monthlyGoalIdParamsSchema,
    body: updateMonthlyGoalBodySchema,
    query: emptyQuerySchema,
  }),
  updateGoal
);
router.delete(
  '/:id',
  validate({
    params: monthlyGoalIdParamsSchema,
    body: emptyBodySchema,
    query: emptyQuerySchema,
  }),
  deleteGoal
);

export default router;
