import { Router } from 'express';
import {
  createUrge,
  deleteUrge,
  listUrges,
} from '../controllers/urge.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createUrgeBodySchema,
  listUrgesQuerySchema,
  urgeIdParamsSchema,
} from '../validators/urge.validator.js';

const router = Router();

router.use(auth);
router.get('/', validate({ query: listUrgesQuerySchema }), listUrges);
router.post('/', validate({ body: createUrgeBodySchema }), createUrge);
router.delete('/:id', validate({ params: urgeIdParamsSchema }), deleteUrge);

export default router;
