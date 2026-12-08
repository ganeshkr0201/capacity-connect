import { Router } from 'express';
import { ROLES, createCourseSchema, updateCourseSchema } from '@capacity-connect/shared';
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

// Resource, assessment, lecture, livestream, and course-chat sub-routes are
// mounted here in later stages as those modules land.
