import { Router } from 'express';
import { ROLES } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { deleteResource } from './resource.controller.js';

export const resourceRoutes = Router();

resourceRoutes.use(authenticate);
resourceRoutes.delete('/:id', authorize(ROLES.TRAINER, ROLES.ADMIN), deleteResource);
