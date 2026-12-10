import { Router } from 'express';
import multer from 'multer';
import { ROLES } from '@capacity-connect/shared';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  getPendingTrainers,
  updateTrainerStatus,
  updateTrainerStatusSchema,
} from './admin.controller.js';
import {
  createAdminBanner,
  deleteAdminBanner,
  listAdminBanners,
  updateAdminBanner,
} from '../banners/banner.controller.js';
import {
  listAllTickets,
  replyTicketSchema,
  replyToTicket,
  updateTicketStatus,
  updateTicketStatusSchema,
} from './adminTickets.controller.js';
import {
  deleteAdminCourse,
  getAdminOverview,
  listAdminCourses,
  listUsers,
  updateAdminCourseStatus,
  updateAdminCourseStatusSchema,
  updateUserStatus,
  updateUserStatusSchema,
} from './adminControl.controller.js';
import { MAX_BANNER_BYTES } from '../banners/banner.service.js';

const bannerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BANNER_BYTES },
});

function handleBannerUpload(req, res, next) {
  bannerUpload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest('Banner image must be 7 MB or smaller.'));
    }
    if (err) {
      return next(err);
    }
    return next();
  });
}

export const adminRoutes = Router();

// Protect all admin endpoints: require valid session and ADMIN role
adminRoutes.use(authenticate, authorize(ROLES.ADMIN));

adminRoutes.get('/trainers/pending', getPendingTrainers);
adminRoutes.patch('/trainers/:id/status', validate(updateTrainerStatusSchema), updateTrainerStatus);

adminRoutes.get('/banners', listAdminBanners);
adminRoutes.post('/banners', handleBannerUpload, createAdminBanner);
adminRoutes.patch('/banners/:id', updateAdminBanner);
adminRoutes.delete('/banners/:id', deleteAdminBanner);

adminRoutes.get('/tickets', listAllTickets);
adminRoutes.post('/tickets/:id/reply', validate(replyTicketSchema), replyToTicket);
adminRoutes.patch('/tickets/:id/status', validate(updateTicketStatusSchema), updateTicketStatus);

adminRoutes.get('/overview', getAdminOverview);
adminRoutes.get('/users', listUsers);
adminRoutes.patch('/users/:id/status', validate(updateUserStatusSchema), updateUserStatus);
adminRoutes.get('/courses', listAdminCourses);
adminRoutes.patch('/courses/:id/status', validate(updateAdminCourseStatusSchema), updateAdminCourseStatus);
adminRoutes.delete('/courses/:id', deleteAdminCourse);
