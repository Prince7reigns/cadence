import { Router } from 'express';
import { getYear } from '../controllers/year.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  yearBodySchema,
  yearParamsSchema,
  yearQuerySchema,
} from '../validators/year.validator.js';

const router = Router();

router.get(
  '/:year',
  auth,
  validate({
    params: yearParamsSchema,
    query: yearQuerySchema,
    body: yearBodySchema,
  }),
  getYear
);

export default router;
