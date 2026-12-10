import mongoose from 'mongoose';
import { z } from 'zod';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../models/user.model.js';
import { Course } from '../../models/course.model.js';
import { Banner } from '../../models/banner.model.js';
import { SupportTicket } from '../../models/traineePortal.models.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const updateUserStatusSchema = z
  .object({
    status: z.enum([USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED]),
  })
  .strict();

export const updateAdminCourseStatusSchema = z
  .object({
    status: z.enum(['draft', 'published', 'archived']),
  })
  .strict();

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getAdminOverview(_req, res, next) {
  try {
    const [
      traineesCount,
      trainersCount,
      pendingTrainersCount,
      totalCoursesCount,
      publishedCoursesCount,
      openTicketsCount,
      activeBannersCount,
    ] = await Promise.all([
      User.countDocuments({ role: ROLES.TRAINEE }),
      User.countDocuments({ role: ROLES.TRAINER, status: USER_STATUS.ACTIVE }),
      User.countDocuments({ role: ROLES.TRAINER, status: USER_STATUS.PENDING }),
      Course.countDocuments({}),
      Course.countDocuments({ status: 'published' }),
      SupportTicket.countDocuments({ status: { $ne: 'Resolved' } }),
      Banner.countDocuments({ isActive: true }),
    ]);

    return ApiResponse.success(res, {
      stats: {
        traineesCount,
        trainersCount,
        pendingTrainersCount,
        totalCoursesCount,
        publishedCoursesCount,
        openTicketsCount,
        activeBannersCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.role && Object.values(ROLES).includes(req.query.role)) {
      query.role = req.query.role;
    }
    if (req.query.status && Object.values(USER_STATUS).includes(req.query.status)) {
      query.status = req.query.status;
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const regex = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      query.$or = [{ firstName: regex }, { lastName: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(query),
    ]);

    return ApiResponse.success(res, {
      users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 0,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest('Invalid user ID'));
    }

    if (req.user?._id?.toString() === id) {
      return next(ApiError.badRequest('Cannot modify your own account status'));
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { status: req.body.status } },
      { new: true }
    );
    if (!user) {
      return next(ApiError.notFound('User not found'));
    }

    return ApiResponse.success(res, { user });
  } catch (error) {
    next(error);
  }
}

export async function listAdminCourses(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const skip = (page - 1) * limit;

    const query = {};
    if (['draft', 'published', 'archived'].includes(req.query.status)) {
      query.status = req.query.status;
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const regex = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      query.$or = [{ title: regex }, { category: regex }];
    }

    const [courses, total] = await Promise.all([
      Course.find(query)
        .populate('trainerId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Course.countDocuments(query),
    ]);

    return ApiResponse.success(res, {
      courses,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 0,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminCourseStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest('Invalid course ID'));
    }

    const { status } = req.body;
    const course = await Course.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    ).populate('trainerId', 'firstName lastName email');

    if (!course) {
      return next(ApiError.notFound('Course not found'));
    }

    return ApiResponse.success(res, { course });
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest('Invalid course ID'));
    }

    const deleted = await Course.findByIdAndDelete(id);
    if (!deleted) {
      return next(ApiError.notFound('Course not found'));
    }

    return ApiResponse.success(res, { deletedId: id });
  } catch (error) {
    next(error);
  }
}
