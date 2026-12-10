import { Router } from 'express';
import {
  ROLES,
  createCourseSchema,
  updateCourseSchema,
  generateCourseDescriptionSchema,
  createAssessmentSchema,
  recordedLectureSchema,
  livestreamSessionSchema,
  lectureCommentSchema,
  liveChatMessageSchema,
} from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { generalLimiter } from '../../middleware/rateLimiter.js';
import {
  createCourse,
  getMyCourses,
  getPublishedCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  generateCourseDescription,
} from './course.controller.js';
import { enrollInCourse } from '../enrollments/enrollment.controller.js';
import {
  maybeUploadResourceFile,
  createCourseResource,
  getCourseResources,
} from '../resources/resource.controller.js';
import {
  createCourseAssessment,
  getCourseAssessments,
} from '../assessments/assessment.controller.js';
import {
  addRecordedLecture,
  deleteRecordedLecture,
  upsertCourseLivestream,
  getCourseLivestream,
  listLectureComments,
  createLectureComment,
  listCourseChatMessages,
  postCourseChatMessage,
} from '../live/live.controller.js';

export const courseRoutes = Router();

courseRoutes.use(authenticate);

courseRoutes.get('/mine', authorize(ROLES.TRAINER), getMyCourses);
courseRoutes.post(
  '/generate-description',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(generateCourseDescriptionSchema),
  generateCourseDescription
);
courseRoutes.post('/', authorize(ROLES.TRAINER), validate(createCourseSchema), createCourse);
courseRoutes.get('/', getPublishedCourses);
courseRoutes.get('/:id', getCourseById);
courseRoutes.patch(
  '/:id',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(updateCourseSchema),
  updateCourse
);
courseRoutes.delete('/:id', authorize(ROLES.TRAINER, ROLES.ADMIN), deleteCourse);
courseRoutes.post('/:id/enroll', authorize(ROLES.TRAINEE), enrollInCourse);

courseRoutes.post(
  '/:courseId/resources',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  maybeUploadResourceFile,
  createCourseResource
);
courseRoutes.get('/:courseId/resources', getCourseResources);

courseRoutes.post(
  '/:courseId/assessments',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(createAssessmentSchema),
  createCourseAssessment
);
courseRoutes.get('/:courseId/assessments', getCourseAssessments);

const writeLimiter = process.env.NODE_ENV === 'test' ? (_req, _res, next) => next() : generalLimiter;

courseRoutes.post(
  '/:courseId/lectures',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(recordedLectureSchema),
  addRecordedLecture
);
courseRoutes.delete(
  '/:courseId/lectures/:lessonId',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  deleteRecordedLecture
);

courseRoutes.put(
  '/:courseId/livestream',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(livestreamSessionSchema),
  upsertCourseLivestream
);
courseRoutes.get('/:courseId/livestream', getCourseLivestream);

courseRoutes.get('/:courseId/lectures/:lessonId/comments', listLectureComments);
courseRoutes.post(
  '/:courseId/lectures/:lessonId/comments',
  writeLimiter,
  validate(lectureCommentSchema),
  createLectureComment
);

courseRoutes.get('/:courseId/chat', listCourseChatMessages);
courseRoutes.post(
  '/:courseId/chat',
  writeLimiter,
  validate(liveChatMessageSchema),
  postCourseChatMessage
);
