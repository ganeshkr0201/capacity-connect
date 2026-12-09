import path from 'path';
import mongoose from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { ENROLLMENT_STATUS, ROLES } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import {
  AssignmentSubmission,
  DailyActivity,
  LectureProgress,
} from '../../models/traineePortal.models.js';
import { getObject, putObject } from '../../services/objectStorage.service.js';
import { extractCourseLessonIds } from './traineeLearn.controller.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

const MAX_ASSIGNMENT_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXT = new Set(['.pdf', '.jpg', '.jpeg', '.png']);

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ASSIGNMENT_BYTES },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
      cb(ApiError.badRequest('Only PDF, JPG, and PNG files under 10 MB are allowed'));
      return;
    }
    cb(null, true);
  },
});

export function uploadAssignmentFile(req, res, next) {
  uploader.single('file')(req, res, (err) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      next(ApiError.badRequest('File size must be under 10 MB'));
      return;
    }
    next(err);
  });
}

export const gradeSubmissionSchema = z
  .object({
    marks: z.coerce.number().min(0, 'Marks cannot be negative'),
    feedback: z.string().trim().max(2000).optional().default(''),
  })
  .strict();

function findLessonInCourse(course, lessonId) {
  for (const phase of course.phases || []) {
    for (const mod of phase.modules || []) {
      for (const lec of mod.lectures || []) {
        if (String(lec.id || lec._id) === String(lessonId)) return lec;
      }
    }
  }
  return course.lessons?.id?.(lessonId) || null;
}

export async function getMyLessonSubmissions(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const [course, enrollment, submissions] = await Promise.all([
      Course.findById(courseId),
      Enrollment.findOne({ userId: req.user._id, courseId }),
      AssignmentSubmission.find({
        userId: req.user._id,
        courseId,
        lessonId: String(lessonId),
      }).sort({ attemptNumber: -1 }),
    ]);

    if (!course) throw ApiError.notFound('Course not found');
    if (!enrollment) throw ApiError.forbidden('You must be enrolled in this course');

    const lesson = findLessonInCourse(course, lessonId);
    if (!lesson) throw ApiError.notFound('Assignment not found in course');

    const maxAttempts = Number(lesson.maxAttempts || 3);
    const attemptsLeft = Math.max(0, maxAttempts - submissions.length);

    return ApiResponse.success(res, {
      submissions,
      attemptsLeft,
      maxAttempts,
      maxPoints: Number(lesson.maxPoints || 100),
    });
  } catch (error) {
    next(error);
  }
}

export async function submitAssignment(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }
    if (!req.file) {
      throw ApiError.badRequest('Please select a PDF, JPG, or PNG file to submit');
    }

    const [course, enrollment] = await Promise.all([
      Course.findById(courseId),
      Enrollment.findOne({ userId: req.user._id, courseId }),
    ]);

    if (!course) throw ApiError.notFound('Course not found');
    if (!enrollment) throw ApiError.forbidden('You must be enrolled in this course');

    const lesson = findLessonInCourse(course, lessonId);
    if (!lesson) throw ApiError.notFound('Assignment not found in course');

    const maxAttempts = Number(lesson.maxAttempts || 3);
    const maxPoints = Number(lesson.maxPoints || 100);
    const usedCount = await AssignmentSubmission.countDocuments({
      userId: req.user._id,
      courseId: course._id,
      lessonId: String(lessonId),
    });

    if (usedCount >= maxAttempts) {
      throw ApiError.badRequest('No attempts remaining for this assignment');
    }

    const { objectKey, sizeBytes } = await putObject({
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
      originalName: req.file.originalname,
    });

    const submission = await AssignmentSubmission.create({
      userId: req.user._id,
      courseId: course._id,
      lessonId: String(lessonId),
      objectKey,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes,
      attemptNumber: usedCount + 1,
      maxPoints,
      status: 'awaiting_review',
    });

    // Submitting counts towards course progress & daily activity
    await LectureProgress.findOneAndUpdate(
      { userId: req.user._id, courseId: course._id, lessonId: String(lessonId) },
      { $set: { completed: true, completedAt: new Date() } },
      { upsert: true, new: true }
    );

    const allLessonIds = extractCourseLessonIds(course);
    const completedCount = await LectureProgress.countDocuments({
      userId: req.user._id,
      courseId: course._id,
      completed: true,
    });
    const pct = Math.min(100, Math.round((completedCount / (allLessonIds.length || 1)) * 100));
    enrollment.progressPercent = pct;
    enrollment.status = pct >= 100 ? ENROLLMENT_STATUS.COMPLETED : ENROLLMENT_STATUS.IN_PROGRESS;
    await enrollment.save();

    const todayKey = new Date().toISOString().slice(0, 10);
    await DailyActivity.findOneAndUpdate(
      { userId: req.user._id, dateKey: todayKey },
      { $inc: { questionsAttempted: 1 } },
      { upsert: true, new: true }
    );

    return ApiResponse.created(res, {
      submission: submission.toJSON(),
      attemptsLeft: Math.max(0, maxAttempts - (usedCount + 1)),
      enrollment: enrollment.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

export async function downloadSubmissionFile(req, res, next) {
  try {
    const { submissionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      throw ApiError.badRequest('Invalid submission ID');
    }

    const submission = await AssignmentSubmission.findById(submissionId);
    if (!submission) {
      throw ApiError.notFound('Submission not found');
    }

    const course = await Course.findById(submission.courseId);
    const isOwnerTrainee = String(submission.userId) === String(req.user._id);
    const isOwningTrainer =
      req.user.role === ROLES.TRAINER && course && String(course.trainerId) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isOwnerTrainee && !isOwningTrainer && !isAdmin) {
      throw ApiError.forbidden('You do not have permission to access this file');
    }

    const obj = await getObject(submission.objectKey);
    if (!obj) {
      throw ApiError.notFound('Stored file not found');
    }

    res.setHeader('Content-Type', obj.contentType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${submission.fileName.replace(/"/g, '')}"`
    );
    return res.status(200).send(obj.data);
  } catch (error) {
    next(error);
  }
}

export async function listTrainerSubmissions(req, res, next) {
  try {
    const myCourses = await Course.find({ trainerId: req.user._id }).select('_id title');
    const courseIds = myCourses.map((c) => c._id);

    const filter = { courseId: { $in: courseIds } };
    if (req.query.status === 'awaiting_review' || req.query.status === 'reviewed') {
      filter.status = req.query.status;
    }

    const submissions = await AssignmentSubmission.find(filter)
      .populate('userId', 'firstName lastName email')
      .populate('courseId', 'title')
      .sort({ createdAt: -1 })
      .limit(100);

    return ApiResponse.success(res, { submissions });
  } catch (error) {
    next(error);
  }
}

export async function gradeSubmission(req, res, next) {
  try {
    const { submissionId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(submissionId)) {
      throw ApiError.badRequest('Invalid submission ID');
    }

    const submission = await AssignmentSubmission.findById(submissionId);
    if (!submission) {
      throw ApiError.notFound('Submission not found');
    }

    const course = await Course.findById(submission.courseId);
    if (
      req.user.role !== ROLES.ADMIN &&
      (!course || String(course.trainerId) !== String(req.user._id))
    ) {
      throw ApiError.forbidden('You can only grade submissions for your own courses');
    }

    const { marks, feedback } = req.body;
    if (marks > submission.maxPoints) {
      throw ApiError.badRequest(`Marks cannot exceed maximum points (${submission.maxPoints})`);
    }

    submission.marks = marks;
    submission.feedback = feedback || '';
    submission.status = 'reviewed';
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();
    await submission.save();

    return ApiResponse.success(res, { submission: submission.toJSON() });
  } catch (error) {
    next(error);
  }
}
