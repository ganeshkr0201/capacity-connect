import { Router } from 'express';
import multer from 'multer';
import {
  educationEntrySchema,
  experienceEntrySchema,
  reorderEntriesSchema,
  reportReviewSchema,
  ROLES,
  updateEducationEntrySchema,
  updateExperienceEntrySchema,
  updateProfileSchema,
} from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { profileMutationLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  deleteMyPhoto,
  deleteMySignature,
  educationHandlers,
  experienceHandlers,
  getMyProfile,
  getTraineeProfile,
  getTrainerProfile,
  reportTrainerReview,
  serveProfilePhoto,
  serveProfileSignature,
  updateMyProfile,
  uploadMyPhoto,
  uploadMySignature,
} from './profile.controller.js';

const photoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
});

function handlePhotoUpload(req, res, next) {
  photoUpload.single('photo')(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest('Profile photo must be 3 MB or smaller.'));
    }
    if (err) {
      return next(err);
    }
    return next();
  });
}

function handleSignatureUpload(req, res, next) {
  photoUpload.single('signature')(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest('Signature image must be 2 MB or smaller.'));
    }
    if (err) {
      return next(err);
    }
    return next();
  });
}

export const profileRoutes = Router();

// Publicly cacheable photo & signature streams by unguessable UUID key
profileRoutes.get('/photos/:key', serveProfilePhoto);
profileRoutes.get('/signatures/:key', serveProfileSignature);

profileRoutes.use(authenticate);

const applyLimiter = process.env.NODE_ENV === 'test' ? (_req, _res, next) => next() : profileMutationLimiter;

profileRoutes.get('/me', getMyProfile);
profileRoutes.patch('/me', applyLimiter, validate(updateProfileSchema), updateMyProfile);

profileRoutes.post('/me/photo', applyLimiter, handlePhotoUpload, uploadMyPhoto);
profileRoutes.delete('/me/photo', applyLimiter, deleteMyPhoto);

profileRoutes.post(
  '/me/signature',
  applyLimiter,
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  handleSignatureUpload,
  uploadMySignature
);
profileRoutes.delete(
  '/me/signature',
  applyLimiter,
  authorize(ROLES.TRAINER, ROLES.ADMIN),
  deleteMySignature
);

profileRoutes.post('/me/experience', applyLimiter, validate(experienceEntrySchema), experienceHandlers.add);
profileRoutes.patch('/me/experience/reorder', applyLimiter, validate(reorderEntriesSchema), experienceHandlers.reorder);
profileRoutes.patch('/me/experience/:entryId', applyLimiter, validate(updateExperienceEntrySchema), experienceHandlers.update);
profileRoutes.delete('/me/experience/:entryId', applyLimiter, experienceHandlers.remove);

profileRoutes.post('/me/education', applyLimiter, validate(educationEntrySchema), educationHandlers.add);
profileRoutes.patch('/me/education/reorder', applyLimiter, validate(reorderEntriesSchema), educationHandlers.reorder);
profileRoutes.patch('/me/education/:entryId', applyLimiter, validate(updateEducationEntrySchema), educationHandlers.update);
profileRoutes.delete('/me/education/:entryId', applyLimiter, educationHandlers.remove);

profileRoutes.post(
  '/reviews/:reviewId/report',
  applyLimiter,
  authorize(ROLES.TRAINER),
  validate(reportReviewSchema),
  reportTrainerReview
);

export const trainerProfileRoutes = Router();
trainerProfileRoutes.use(authenticate);
trainerProfileRoutes.get('/:id', getTrainerProfile);

export const traineeProfileRoutes = Router();
traineeProfileRoutes.use(authenticate);
traineeProfileRoutes.get('/:id', getTraineeProfile);
