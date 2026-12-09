import { Router } from 'express';
import { ROLES, createCourseSchema, updateCourseSchema, createAssessmentSchema } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import {
  createCourse,
  getMyCourses,
  getPublishedCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
} from './course.controller.js';
import { enrollInCourse } from '../enrollments/enrollment.controller.js';
import {
  createCourseAssessment,
  getCourseAssessments,
} from '../assessments/assessment.controller.js';
import {
  maybeUploadResourceFile,
  createCourseResource,
  getCourseResources,
} from '../resources/resource.controller.js';

export const courseRoutes = Router();

courseRoutes.use(authenticate);

courseRoutes.get('/mine', authorize(ROLES.TRAINER), getMyCourses);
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
  '/:courseId/assessments',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  validate(createAssessmentSchema),
  createCourseAssessment
);
courseRoutes.get('/:courseId/assessments', getCourseAssessments);

courseRoutes.post(
  '/:courseId/resources',
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  maybeUploadResourceFile,
  createCourseResource
);
courseRoutes.get('/:courseId/resources', getCourseResources);

// Lecture, livestream, and course-chat sub-routes are
// mounted here in later stages as those modules land.
