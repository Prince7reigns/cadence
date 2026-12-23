import { Router } from 'express';
import {
  deleteHabitLog,
  upsertHabitLog,
} from '../controllers/habitLog.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  deleteHabitLogQuerySchema,
  upsertHabitLogBodySchema,
} from '../validators/daily.validator.js';

const router = Router();

router.use(auth);
router.put(
  '/',
  validate({ body: upsertHabitLogBodySchema }),
  upsertHabitLog
);
router.delete(
  '/',
  validate({ query: deleteHabitLogQuerySchema }),
  deleteHabitLog
);

export default router;
