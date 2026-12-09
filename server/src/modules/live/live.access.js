import mongoose from 'mongoose';
import { COURSE_STATUS, ROLES } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { ApiError } from '../../utils/ApiError.js';

export async function assertCourseAccess(courseId, user, { requireManage = false } = {}) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest('Invalid course ID');
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound('Course not found');
  }

  if (user.role === ROLES.ADMIN) {
    return course;
  }

  if (user.role === ROLES.TRAINER) {
    if (String(course.trainerId) !== String(user._id)) {
      throw ApiError.forbidden('You do not own this course');
    }
    return course;
  }

  if (requireManage) {
    throw ApiError.forbidden('Only trainers or admins can manage course content');
  }

  if (course.status !== COURSE_STATUS.PUBLISHED) {
    throw ApiError.forbidden('Course is not published');
  }

  const enrolled = await Enrollment.exists({
    userId: user._id,
    courseId: course._id,
  });

  if (!enrolled) {
    throw ApiError.forbidden('You must be enrolled in this course');
  }

  return course;
}

export function formatAuthorName(user) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return full || user.email;
}
