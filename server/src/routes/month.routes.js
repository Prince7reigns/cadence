import { Router } from 'express';
import { getMonth } from '../controllers/month.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  emptyBodySchema,
  emptyQuerySchema,
  monthParamsSchema,
} from '../validators/month.validator.js';

const router = Router();

router.use(auth);
router.get(
  '/:year/:month',
  validate({
    params: monthParamsSchema,
    query: emptyQuerySchema,
    body: emptyBodySchema,
  }),
  getMonth
);

export default router;
