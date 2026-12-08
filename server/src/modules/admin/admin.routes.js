import { Router } from 'express';
import { ROLES } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  getPendingTrainers,
  updateTrainerStatus,
  updateTrainerStatusSchema,
} from './admin.controller.js';

export const adminRoutes = Router();

// Protect all admin endpoints: require valid session and ADMIN role
adminRoutes.use(authenticate, authorize(ROLES.ADMIN));

adminRoutes.get('/trainers/pending', getPendingTrainers);
adminRoutes.patch('/trainers/:id/status', validate(updateTrainerStatusSchema), updateTrainerStatus);

