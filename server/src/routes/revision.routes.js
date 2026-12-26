import { Router } from 'express';
import {
  archiveRevision,
  createRevision,
  listRevisions,
  reviewRevision,
  updateRevision,
} from '../controllers/revision.controller.js';
import { auth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import {
  createRevisionBodySchema,
  listRevisionsQuerySchema,
  reviewRevisionBodySchema,
  revisionIdParamsSchema,
  updateRevisionBodySchema,
} from '../validators/revision.validator.js';

const router = Router();

router.use(auth);

router.get('/', validate({ query: listRevisionsQuerySchema }), listRevisions);
router.post('/', validate({ body: createRevisionBodySchema }), createRevision);
router.patch(
  '/:id',
  validate({ params: revisionIdParamsSchema, body: updateRevisionBodySchema }),
  updateRevision
);
router.post(
  '/:id/review',
  validate({ params: revisionIdParamsSchema, body: reviewRevisionBodySchema }),
  reviewRevision
);
router.delete(
  '/:id',
  validate({ params: revisionIdParamsSchema }),
  archiveRevision
);

export default router;
