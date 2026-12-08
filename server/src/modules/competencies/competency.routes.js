import { Router } from 'express';
import {
  ROLES,
  createCompetencySchema,
  updateTraineeCompetencySchema,
} from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  listCompetencies,
  createCompetency,
  updateMyCompetencyLevel,
  getMyGapAnalysis,
} from './competency.controller.js';

export const competencyRoutes = Router();

competencyRoutes.use(authenticate);

competencyRoutes.get('/', listCompetencies);
competencyRoutes.post(
  '/',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(createCompetencySchema),
  createCompetency
);
competencyRoutes.get('/gap-analysis/me', authorize(ROLES.TRAINEE), getMyGapAnalysis);
competencyRoutes.patch(
  '/me/:competencyId',
  authorize(ROLES.TRAINEE),
  validate(updateTraineeCompetencySchema),
  updateMyCompetencyLevel
);
