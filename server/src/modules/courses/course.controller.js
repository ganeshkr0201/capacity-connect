import mongoose from 'mongoose';
import { COURSE_STATUS, ROLES } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export async function createCourse(req, res, next) {
  try {
    const course = await Course.create({
      ...req.body,
      trainerId: req.user._id,
      status: req.body.status || COURSE_STATUS.DRAFT,
    });

    return ApiResponse.created(res, { course: course.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function getMyCourses(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { trainerId: req.user._id };

    if (req.query.status && Object.values(COURSE_STATUS).includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [courses, total] = await Promise.all([
      Course.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Course.countDocuments(filter),
    ]);

    return ApiResponse.success(res, {
      courses,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublishedCourses(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { status: COURSE_STATUS.PUBLISHED };

    if (req.query.category && typeof req.query.category === 'string') {
      filter.category = req.query.category.trim();
    }
    if (req.query.q && typeof req.query.q === 'string' && req.query.q.trim()) {
      const escaped = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate('trainerId', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Course.countDocuments(filter),
    ]);

    return ApiResponse.success(res, {
      courses,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCourseById(req, res, next) {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = isObjectId ? { _id: id } : { slug: id.toLowerCase() };

    const course = await Course.findOne(query).populate('trainerId', 'firstName lastName');
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner =
      req.user.role === ROLES.TRAINER &&
      course.trainerId?._id?.toString() === req.user._id.toString();

    if (course.status !== COURSE_STATUS.PUBLISHED && !isAdmin && !isOwner) {
      throw ApiError.notFound('Course not found');
    }

    return ApiResponse.success(res, { course });
  } catch (error) {
    next(error);
  }
}

export async function updateCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const course = await Course.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = course.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only modify your own courses');
    }

    Object.assign(course, req.body);
    await course.save();

    return ApiResponse.success(res, { course: course.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function deleteCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const course = await Course.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = course.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only delete your own courses');
    }

    await course.deleteOne();
    return ApiResponse.success(res, { message: 'Course deleted successfully' });
  } catch (error) {
    next(error);
  }
}
