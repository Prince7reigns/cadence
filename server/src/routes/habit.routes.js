import { Router } from 'express';
import {
  archiveHabit,
  createHabit,
  deleteHabit,
  listHabits,
  updateHabit,
} from '../controllers/habit.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  archiveHabitBodySchema,
  createHabitSchema,
  habitIdParamsSchema,
  listHabitsQuerySchema,
  updateHabitSchema,
} from '../validators/habit.validator.js';

const router = Router();

router.use(auth);
router.get('/', validate({ query: listHabitsQuerySchema }), listHabits);
router.post('/', validate({ body: createHabitSchema }), createHabit);
router.patch(
  '/:id',
  validate({ params: habitIdParamsSchema, body: updateHabitSchema }),
  updateHabit
);
router.post(
  '/:id/archive',
  validate({ params: habitIdParamsSchema, body: archiveHabitBodySchema }),
  archiveHabit
);
router.delete('/:id', validate({ params: habitIdParamsSchema }), deleteHabit);

export default router;
