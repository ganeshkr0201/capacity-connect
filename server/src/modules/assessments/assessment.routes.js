import { Router } from 'express';
import { ROLES, submitAssessmentSchema } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  submitAssessment,
  getMyAssessmentAttempts,
} from './assessment.controller.js';

export const assessmentRoutes = Router();

assessmentRoutes.use(authenticate, authorize(ROLES.TRAINEE));
assessmentRoutes.post('/:id/submit', validate(submitAssessmentSchema), submitAssessment);
assessmentRoutes.get('/:id/attempts/me', getMyAssessmentAttempts);
