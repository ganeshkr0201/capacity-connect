import { Router } from 'express';
import { ROLES, updateCourseSchema } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  downloadSubmissionFile,
  gradeSubmission,
  gradeSubmissionSchema,
  listTrainerSubmissions,
} from '../trainee/assignment.controller.js';
import {
  createTicket,
  createTicketSchema,
  listMyTickets,
} from '../trainee/trainee.controller.js';
import { getTrainerOverview } from './trainerOverview.controller.js';
import { getMyCourses, updateCourse } from '../courses/course.controller.js';

export const trainerRoutes = Router();

trainerRoutes.use(authenticate, authorize(ROLES.TRAINER, ROLES.ADMIN));

trainerRoutes.get('/overview', getTrainerOverview);
trainerRoutes.get('/courses', getMyCourses);
trainerRoutes.patch('/courses/:id', validate(updateCourseSchema), updateCourse);
trainerRoutes.get('/tickets', listMyTickets);
trainerRoutes.post('/tickets', validate(createTicketSchema), createTicket);
trainerRoutes.get('/submissions', listTrainerSubmissions);
trainerRoutes.get('/submissions/:submissionId/file', downloadSubmissionFile);
trainerRoutes.patch(
  '/submissions/:submissionId/grade',
  validate(gradeSubmissionSchema),
  gradeSubmission
);
