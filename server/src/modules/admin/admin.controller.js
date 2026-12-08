import mongoose from 'mongoose';
import { z } from 'zod';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../models/user.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

export const updateTrainerStatusSchema = z
  .object({
    status: z.enum([USER_STATUS.ACTIVE, USER_STATUS.REJECTED]),
  })
  .strict();

export async function getPendingTrainers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const rawLimit = parseInt(req.query.limit, 10) || 20;
    const limit = Math.min(100, Math.max(1, rawLimit));
    const skip = (page - 1) * limit;

    const query = { role: ROLES.TRAINER, status: USER_STATUS.PENDING };

    const [trainers, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 0;

    return ApiResponse.success(res, {
      trainers,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTrainerStatus(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid trainer ID');
    }

    const { status } = req.body;

    const updatedTrainer = await User.findOneAndUpdate(
      { _id: id, role: ROLES.TRAINER, status: USER_STATUS.PENDING },
      { $set: { status } },
      { new: true }
    );

    if (!updatedTrainer) {
      const existingUser = await User.findById(id);
      if (!existingUser || existingUser.role !== ROLES.TRAINER) {
        throw ApiError.notFound('Trainer not found');
      }
      throw new ApiError(409, 'Trainer account is no longer pending approval', 'STATUS_CONFLICT');
    }

    return ApiResponse.success(res, { user: updatedTrainer });
  } catch (err) {
    next(err);
  }
}

