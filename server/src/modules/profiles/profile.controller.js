import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../models/user.model.js';
import { Course } from '../../models/course.model.js';
import { LessonRating } from '../../models/traineePortal.models.js';
import { ReviewReport } from '../../models/reviewReport.model.js';
import { getObject } from '../../services/objectStorage.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import {
  assertValidObjectId,
  buildMyProfilePayload,
  computeTraineeMetrics,
  computeTrainerMetrics,
  isTrainerOfTrainee,
  processAndStoreProfilePhoto,
  processAndStoreSignature,
  projectPublicProfile,
  removeStoredPhoto,
} from './profile.service.js';

export async function getMyProfile(req, res, next) {
  try {
    const profile = await buildMyProfilePayload(req.user);
    return ApiResponse.success(res, { profile });
  } catch (error) {
    next(error);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const payload = { ...req.body };
    if (Object.prototype.hasOwnProperty.call(payload, 'about')) {
      payload.bio = payload.about;
      delete payload.about;
    }

    if (payload.socialLinks) {
      const existing = req.user.socialLinks?.toObject
        ? req.user.socialLinks.toObject()
        : req.user.socialLinks || {};
      payload.socialLinks = { ...existing, ...payload.socialLinks };
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: payload },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw ApiError.notFound('User not found');
    }

    const profile = await buildMyProfilePayload(updated);
    return ApiResponse.success(res, { profile });
  } catch (error) {
    next(error);
  }
}

export async function uploadMyPhoto(req, res, next) {
  try {
    const { photoObjectKey, photoUrl } = await processAndStoreProfilePhoto(req.file);
    const oldKey = req.user.photoObjectKey;

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { photoObjectKey, photoUrl } },
      { new: true }
    );

    if (oldKey && oldKey !== photoObjectKey) {
      await removeStoredPhoto(oldKey);
    }

    const profile = await buildMyProfilePayload(updated);
    return ApiResponse.success(res, {
      photoUrl: updated.photoUrl,
      photoObjectKey: updated.photoObjectKey,
      profile,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMyPhoto(req, res, next) {
  try {
    const oldKey = req.user.photoObjectKey;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { photoObjectKey: null, photoUrl: null } },
      { new: true }
    );

    if (oldKey) {
      await removeStoredPhoto(oldKey);
    }

    const profile = await buildMyProfilePayload(updated);
    return ApiResponse.success(res, {
      photoUrl: null,
      profile,
    });
  } catch (error) {
    next(error);
  }
}

export async function serveProfilePhoto(req, res, next) {
  try {
    const key = `profiles/${req.params.key}`;
    const stored = await getObject(key);
    if (!stored) {
      throw ApiError.notFound('Photo not found');
    }
    res.setHeader('Content-Type', stored.contentType || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(stored.data);
  } catch (error) {
    next(error);
  }
}

export async function uploadMySignature(req, res, next) {
  try {
    const { signatureObjectKey, signatureUrl } = await processAndStoreSignature(req.file);
    const oldKey = req.user.signatureObjectKey;

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { signatureObjectKey, signatureUrl } },
      { new: true }
    );

    if (oldKey && oldKey !== signatureObjectKey) {
      await removeStoredPhoto(oldKey);
    }

    const profile = await buildMyProfilePayload(updated);
    return ApiResponse.success(res, {
      signatureUrl: updated.signatureUrl,
      signatureObjectKey: updated.signatureObjectKey,
      profile,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMySignature(req, res, next) {
  try {
    const oldKey = req.user.signatureObjectKey;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { signatureObjectKey: null, signatureUrl: null } },
      { new: true }
    );

    if (oldKey) {
      await removeStoredPhoto(oldKey);
    }

    const profile = await buildMyProfilePayload(updated);
    return ApiResponse.success(res, {
      signatureUrl: null,
      profile,
    });
  } catch (error) {
    next(error);
  }
}

export async function serveProfileSignature(req, res, next) {
  try {
    const key = `signatures/${req.params.key}`;
    const stored = await getObject(key);
    if (!stored) {
      throw ApiError.notFound('Signature not found');
    }
    res.setHeader('Content-Type', stored.contentType || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(stored.data);
  } catch (error) {
    next(error);
  }
}

function createSubdocHandlers(fieldName) {
  return {
    async add(req, res, next) {
      try {
        const user = await User.findById(req.user._id);
        if (!user) throw ApiError.notFound('User not found');
        if (user[fieldName].length >= 20) {
          throw ApiError.badRequest(`At most 20 ${fieldName} entries are allowed.`);
        }
        const entry = { ...req.body, order: user[fieldName].length };
        user[fieldName].push(entry);
        await user.save();
        const created = user[fieldName][user[fieldName].length - 1];
        const profile = await buildMyProfilePayload(user);
        return ApiResponse.created(res, {
          entry: created.toJSON(),
          [fieldName]: user[fieldName].map((e) => e.toJSON()),
          profile,
        });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        assertValidObjectId(req.params.entryId, 'entry ID');
        const user = await User.findById(req.user._id);
        if (!user) throw ApiError.notFound('User not found');
        const entry = user[fieldName].id(req.params.entryId);
        if (!entry) {
          throw ApiError.notFound(`${fieldName} entry not found`);
        }
        Object.assign(entry, req.body);
        await user.save();
        const profile = await buildMyProfilePayload(user);
        return ApiResponse.success(res, {
          entry: entry.toJSON(),
          [fieldName]: user[fieldName].map((e) => e.toJSON()),
          profile,
        });
      } catch (error) {
        next(error);
      }
    },

    async remove(req, res, next) {
      try {
        assertValidObjectId(req.params.entryId, 'entry ID');
        const user = await User.findById(req.user._id);
        if (!user) throw ApiError.notFound('User not found');
        const entry = user[fieldName].id(req.params.entryId);
        if (!entry) {
          throw ApiError.notFound(`${fieldName} entry not found`);
        }
        entry.deleteOne();
        await user.save();
        const profile = await buildMyProfilePayload(user);
        return ApiResponse.success(res, {
          [fieldName]: user[fieldName].map((e) => e.toJSON()),
          profile,
        });
      } catch (error) {
        next(error);
      }
    },

    async reorder(req, res, next) {
      try {
        const user = await User.findById(req.user._id);
        if (!user) throw ApiError.notFound('User not found');
        const { orderedIds } = req.body;
        const map = new Map(user[fieldName].map((item) => [String(item._id), item]));
        const reordered = [];
        for (const id of orderedIds) {
          const found = map.get(id);
          if (found) {
            reordered.push(found);
            map.delete(id);
          }
        }
        for (const remaining of map.values()) {
          reordered.push(remaining);
        }
        reordered.forEach((item, idx) => {
          item.order = idx;
        });
        user[fieldName] = reordered;
        await user.save();
        const profile = await buildMyProfilePayload(user);
        return ApiResponse.success(res, {
          [fieldName]: user[fieldName].map((e) => e.toJSON()),
          profile,
        });
      } catch (error) {
        next(error);
      }
    },
  };
}

export const experienceHandlers = createSubdocHandlers('experience');
export const educationHandlers = createSubdocHandlers('education');

export async function getTrainerProfile(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'trainer ID');
    const target = await User.findOne({
      _id: req.params.id,
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    });
    if (!target) {
      throw ApiError.notFound('Trainer profile not found');
    }

    const isOwner = String(req.user._id) === String(target._id);
    const includeEmail = isOwner || Boolean(target.showEmail);
    const publicData = projectPublicProfile(target, { includeEmail });
    const metrics = await computeTrainerMetrics(target._id);

    return ApiResponse.success(res, {
      trainer: {
        ...publicData,
        ...metrics,
        isOwner,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getTraineeProfile(req, res, next) {
  try {
    assertValidObjectId(req.params.id, 'trainee ID');
    const target = await User.findOne({
      _id: req.params.id,
      role: ROLES.TRAINEE,
    });
    if (!target) {
      throw ApiError.notFound('Trainee profile not found');
    }

    const isOwner = String(req.user._id) === String(target._id);
    const isAdmin = req.user.role === ROLES.ADMIN;
    let isEnrolledTrainer = false;

    if (!isOwner && !isAdmin) {
      if (req.user.role === ROLES.TRAINER) {
        isEnrolledTrainer = await isTrainerOfTrainee(req.user._id, target._id);
      }
      if (!isEnrolledTrainer) {
        throw ApiError.forbidden('You do not have permission to view this trainee profile');
      }
    }

    const includeEmail = isOwner || isAdmin || Boolean(target.showEmail);
    const publicData = projectPublicProfile(target, { includeEmail });
    const shareProgress = isOwner || isAdmin ? true : target.shareProgress !== false;

    const metrics = await computeTraineeMetrics(target._id, {
      scopeTrainerId: !isOwner && !isAdmin && isEnrolledTrainer ? req.user._id : null,
      includeCertificates: isOwner || isAdmin,
      shareProgress,
    });

    return ApiResponse.success(res, {
      trainee: {
        ...publicData,
        ...metrics,
        shareProgress: target.shareProgress !== false,
        isOwner,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function reportTrainerReview(req, res, next) {
  try {
    assertValidObjectId(req.params.reviewId, 'review ID');
    const review = await LessonRating.findById(req.params.reviewId);
    if (!review) {
      throw ApiError.notFound('Review not found');
    }

    const course = await Course.findById(review.courseId).select('trainerId');
    if (!course || String(course.trainerId) !== String(req.user._id)) {
      throw ApiError.forbidden('You can only report reviews on your own courses');
    }

    const report = await ReviewReport.findOneAndUpdate(
      { reviewId: review._id, reportedBy: req.user._id },
      {
        $set: {
          courseId: course._id,
          reason: req.body.reason,
          status: 'open',
        },
      },
      { upsert: true, new: true }
    );

    return ApiResponse.created(res, { report: report.toJSON() });
  } catch (error) {
    next(error);
  }
}
