import { Router } from 'express';
import { ROLES, lessonProgressSchema } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { getMyEnrollments, updateLessonProgress } from './enrollment.controller.js';

export const enrollmentRoutes = Router();

enrollmentRoutes.use(authenticate, authorize(ROLES.TRAINEE));

enrollmentRoutes.get('/me', getMyEnrollments);
enrollmentRoutes.patch(
  '/:courseId/lessons/:lessonId/progress',
  validate(lessonProgressSchema),
  updateLessonProgress
);
