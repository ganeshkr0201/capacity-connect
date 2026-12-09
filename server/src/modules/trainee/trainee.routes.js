import { Router } from 'express';
import { ROLES } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  createCallback,
  createCallbackSchema,
  createTicket,
  createTicketSchema,
  getExploreMeta,
  getOverviewMeta,
  getUpcomingEvents,
  listMyTickets,
  registerForEvent,
} from './trainee.controller.js';
import {
  getLearnState,
  getLessonNote,
  getLessonRating,
  lessonNoteSchema,
  lessonRatingSchema,
  saveVideoProgress,
  upsertLessonNote,
  upsertLessonRating,
  videoProgressSchema,
} from './traineeLearn.controller.js';
import {
  downloadSubmissionFile,
  getMyLessonSubmissions,
  submitAssignment,
  uploadAssignmentFile,
} from './assignment.controller.js';

export const traineeRoutes = Router();

traineeRoutes.use(authenticate, authorize(ROLES.TRAINEE));

traineeRoutes.get('/explore-meta', getExploreMeta);
traineeRoutes.get('/overview-meta', getOverviewMeta);
traineeRoutes.get('/events/upcoming', getUpcomingEvents);
traineeRoutes.post('/events/:id/register', registerForEvent);
traineeRoutes.get('/tickets', listMyTickets);
traineeRoutes.post('/tickets', validate(createTicketSchema), createTicket);
traineeRoutes.post('/callbacks', validate(createCallbackSchema), createCallback);

traineeRoutes.get('/learn/:courseId/state', getLearnState);
traineeRoutes.patch(
  '/learn/:courseId/lessons/:lessonId/progress',
  validate(videoProgressSchema),
  saveVideoProgress
);
traineeRoutes.get('/learn/:courseId/lessons/:lessonId/notes', getLessonNote);
traineeRoutes.put(
  '/learn/:courseId/lessons/:lessonId/notes',
  validate(lessonNoteSchema),
  upsertLessonNote
);
traineeRoutes.get('/learn/:courseId/lessons/:lessonId/rating', getLessonRating);
traineeRoutes.put(
  '/learn/:courseId/lessons/:lessonId/rating',
  validate(lessonRatingSchema),
  upsertLessonRating
);

traineeRoutes.get('/learn/:courseId/lessons/:lessonId/submissions', getMyLessonSubmissions);
traineeRoutes.post(
  '/learn/:courseId/lessons/:lessonId/submissions',
  uploadAssignmentFile,
  submitAssignment
);
traineeRoutes.get('/submissions/:submissionId/file', downloadSubmissionFile);
