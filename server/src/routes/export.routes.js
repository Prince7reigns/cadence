import { Router } from 'express';
import { exportData } from '../controllers/export.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { exportQuerySchema } from '../validators/revision.validator.js';

const router = Router();

router.get('/', auth, validate({ query: exportQuerySchema }), exportData);

export default router;
