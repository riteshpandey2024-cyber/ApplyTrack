import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  getApplication,
  listApplications,
  updateApplication,
} from '../controllers/application.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  applicationIdParamsSchema,
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/application.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: listApplicationsQuerySchema }), listApplications);
router.post('/', validate({ body: createApplicationSchema }), createApplication);
router.get('/:id', validate({ params: applicationIdParamsSchema }), getApplication);
router.put(
  '/:id',
  validate({ params: applicationIdParamsSchema, body: updateApplicationSchema }),
  updateApplication
);
router.delete('/:id', validate({ params: applicationIdParamsSchema }), deleteApplication);

export default router;
