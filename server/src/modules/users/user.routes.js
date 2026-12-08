import { Router } from 'express';
import { updateProfileSchema } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { getMyProfile, updateMyProfile } from './user.controller.js';

export const userRoutes = Router();

userRoutes.use(authenticate);
userRoutes.get('/me', getMyProfile);
userRoutes.patch('/me', validate(updateProfileSchema), updateMyProfile);
