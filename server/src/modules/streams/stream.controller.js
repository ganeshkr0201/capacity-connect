import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { ENROLLMENT_STATUS, ROLES } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { env } from '../../config/environment.js';

const DEFAULT_CHUNK_SIZE = 1024 * 1024; // 1 MB

export async function streamLessonVideo(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId) || !mongoose.Types.ObjectId.isValid(lessonId)) {
      throw ApiError.badRequest('Invalid course or lesson ID');
    }

    const course = await Course.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const lesson = course.lessons.id(lessonId);
    if (!lesson || !lesson.videoFileName) {
      throw ApiError.notFound('Lesson video not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwnerTrainer =
      req.user.role === ROLES.TRAINER && course.trainerId.toString() === req.user._id.toString();

    if (!isAdmin && !isOwnerTrainer) {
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
        throw ApiError.forbidden('You must be enrolled in this course to stream its video');
      }
    }

    const safeFileName = path.basename(lesson.videoFileName);
    const videosRoot = path.resolve(env.UPLOAD_DIR, 'videos');
    const filePath = path.resolve(videosRoot, safeFileName);

    if (!filePath.startsWith(`${videosRoot}${path.sep}`)) {
      throw ApiError.badRequest('Invalid video path');
    }

    let stat;
    try {
      stat = await fs.promises.stat(filePath);
    } catch {
      throw ApiError.notFound('Video file not found on server');
    }

    const fileSize = stat.size;
    const rangeHeader = req.headers.range;

    if (!rangeHeader) {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, max-age=3600',
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      res.status(416).end();
      return;
    }

    const start = Number.parseInt(match[1], 10);
    const requestedEnd = match[2]
      ? Number.parseInt(match[2], 10)
      : Math.min(start + DEFAULT_CHUNK_SIZE - 1, fileSize - 1);
    const end = Math.min(requestedEnd, fileSize - 1);

    if (Number.isNaN(start) || Number.isNaN(end) || start >= fileSize || start > end) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      res.status(416).end();
      return;
    }

    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'private, max-age=3600',
    });

    fs.createReadStream(filePath, { start, end }).pipe(res);
  } catch (error) {
    next(error);
  }
}
