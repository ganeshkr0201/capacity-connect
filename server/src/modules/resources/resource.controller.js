import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import mongoose from 'mongoose';
import {
  ENROLLMENT_STATUS,
  ROLES,
  createResourceSchema,
} from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Resource } from '../../models/resource.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { env } from '../../config/environment.js';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'video/mp4',
  'image/png',
  'image/jpeg',
  'text/plain',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.mp4', '.png', '.jpg', '.jpeg', '.txt']);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    const dir = path.resolve(env.UPLOAD_DIR, 'resources');
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    const ext = path.extname(path.basename(file.originalname)).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: env.MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(path.basename(file.originalname)).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(new ApiError(400, 'Unsupported file type', 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

export function maybeUploadResourceFile(req, res, next) {
  if (req.is('multipart/form-data')) {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err instanceof ApiError) return next(err);
        if (err instanceof multer.MulterError) {
          return next(ApiError.badRequest(err.message));
        }
        return next(err);
      }
      next();
    });
    return;
  }
  next();
}

export async function createCourseResource(req, res, next) {
  try {
    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const parsed = createResourceSchema.safeParse(req.body);
    if (!parsed.success) {
      throw ApiError.badRequest(
        parsed.error.errors[0]?.message || 'Validation failed',
        'VALIDATION_ERROR'
      );
    }

    const course = await Course.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = course.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only attach resources to your own courses');
    }

    const resource = await Resource.create({
      courseId: course._id,
      lessonId: parsed.data.lessonId || null,
      trainerId: req.user._id,
      title: parsed.data.title,
      type: parsed.data.type,
      url: parsed.data.url || null,
      fileName: req.file ? path.basename(req.file.filename) : null,
      mimeType: req.file ? req.file.mimetype : null,
      size: req.file ? req.file.size : null,
    });

    return ApiResponse.created(res, { resource: resource.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function getCourseResources(req, res, next) {
  try {
    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const course = await Course.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner =
      req.user.role === ROLES.TRAINER && course.trainerId.toString() === req.user._id.toString();

    if (!isAdmin && !isOwner) {
      const enrollment = await Enrollment.findOne({
        userId: req.user._id,
        courseId: course._id,
        status: {
          $in: [
            ENROLLMENT_STATUS.ENROLLED,
            ENROLLMENT_STATUS.IN_PROGRESS,
            ENROLLMENT_STATUS.COMPLETED,
          ],
        },
      });
      if (!enrollment) {
        throw ApiError.forbidden('You must be enrolled in this course to access resources');
      }
    }

    const resources = await Resource.find({ courseId: course._id }).sort({ createdAt: -1 });
    return ApiResponse.success(res, { resources });
  } catch (error) {
    next(error);
  }
}

export async function deleteResource(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid resource ID');
    }

    const resource = await Resource.findById(id);
    if (!resource) {
      throw ApiError.notFound('Resource not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = resource.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only delete your own resources');
    }

    if (resource.fileName) {
      const safeName = path.basename(resource.fileName);
      const resourcesRoot = path.resolve(env.UPLOAD_DIR, 'resources');
      const filePath = path.resolve(resourcesRoot, safeName);
      if (filePath.startsWith(`${resourcesRoot}${path.sep}`) && fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    }

    await resource.deleteOne();
    return ApiResponse.success(res, { message: 'Resource deleted successfully' });
  } catch (error) {
    next(error);
  }
}
