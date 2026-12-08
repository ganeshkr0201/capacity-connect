import { User } from '../../models/user.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

export async function getMyProfile(req, res, next) {
  try {
    return ApiResponse.success(res, { user: req.user.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const allowedUpdates = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: allowedUpdates },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw ApiError.notFound('User not found');
    }

    return ApiResponse.success(res, { user: updated.toJSON() });
  } catch (error) {
    next(error);
  }
}
