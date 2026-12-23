import { Router } from 'express';
import { getToday } from '../controllers/today.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { todayQuerySchema } from '../validators/daily.validator.js';

const router = Router();

router.get('/', auth, validate({ query: todayQuerySchema }), getToday);

export default router;
