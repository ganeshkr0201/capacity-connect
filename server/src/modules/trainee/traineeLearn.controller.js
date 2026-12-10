import mongoose from 'mongoose';
import { z } from 'zod';
import { ENROLLMENT_STATUS } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import {
  DailyActivity,
  LectureProgress,
  LessonNote,
  LessonRating,
} from '../../models/traineePortal.models.js';
import { Certificate } from '../../models/certificate.model.js';
import {
  evaluateAndIssueCertificate,
  getCertificateStatus,
} from '../../services/certificate.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const videoProgressSchema = z
  .object({
    positionSeconds: z.coerce.number().min(0).max(86400),
    watchedSecondsDelta: z.coerce.number().min(0).max(3600).default(0),
    durationSeconds: z.coerce.number().min(0).max(86400).default(0),
    completed: z.boolean().optional(),
  })
  .strict();

export const lessonNoteSchema = z
  .object({
    content: z.string().max(10000),
  })
  .strict();

export const lessonRatingSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(1000).optional().default(''),
  })
  .strict();

export function extractCourseLessonIds(course) {
  const ids = [];
  if (Array.isArray(course.phases) && course.phases.length > 0) {
    for (const phase of course.phases) {
      for (const mod of phase.modules || []) {
        for (const lec of mod.lectures || []) {
          const id = lec.id || lec._id;
          if (id) ids.push(String(id));
        }
      }
    }
  }
  if (ids.length === 0 && Array.isArray(course.lessons)) {
    for (const l of course.lessons) {
      const id = l._id || l.id;
      if (id) ids.push(String(id));
    }
  }
  return ids;
}

async function requireEnrolledCourse(courseId, userId) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest('Invalid course ID');
  }
  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ userId, courseId }),
  ]);
  if (!course) {
    throw ApiError.notFound('Course not found');
  }
  if (!enrollment) {
    throw ApiError.forbidden('You must be enrolled in this course');
  }
  return { course, enrollment };
}

export async function getLearnState(req, res, next) {
  try {
    const { course, enrollment } = await requireEnrolledCourse(req.params.courseId, req.user._id);
    const records = await LectureProgress.find({
      userId: req.user._id,
      courseId: course._id,
    });

    const progressByLesson = {};
    for (const rec of records) {
      progressByLesson[rec.lessonId] = rec.toJSON();
    }

    return ApiResponse.success(res, {
      course: course.toJSON(),
      enrollment: enrollment.toJSON(),
      progressByLesson,
    });
  } catch (error) {
    next(error);
  }
}

export async function saveVideoProgress(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const { course, enrollment } = await requireEnrolledCourse(courseId, req.user._id);

    const allLessonIds = extractCourseLessonIds(course);
    if (!allLessonIds.includes(String(lessonId))) {
      throw ApiError.notFound('Lesson not found in course');
    }

    const { positionSeconds, watchedSecondsDelta, durationSeconds } = req.body;

    const existing = await LectureProgress.findOne({
      userId: req.user._id,
      courseId: course._id,
      lessonId: String(lessonId),
    });

    const nextWatched = (existing?.watchedSeconds || 0) + watchedSecondsDelta;
    const effectiveDuration = durationSeconds || existing?.durationSeconds || 0;
    const reachedCompletion =
      Boolean(existing?.completed) ||
      Boolean(req.body.completed) ||
      (effectiveDuration > 0 && nextWatched / effectiveDuration >= 0.9);

    const progress = await LectureProgress.findOneAndUpdate(
      {
        userId: req.user._id,
        courseId: course._id,
        lessonId: String(lessonId),
      },
      {
        $set: {
          positionSeconds,
          watchedSeconds: nextWatched,
          durationSeconds: effectiveDuration,
          completed: reachedCompletion,
          ...(reachedCompletion && !existing?.completedAt ? { completedAt: new Date() } : {}),
        },
      },
      { upsert: true, new: true }
    );

    if (watchedSecondsDelta > 0) {
      const todayKey = new Date().toISOString().slice(0, 10);
      const addedMinutes = Math.max(1, Math.round(watchedSecondsDelta / 60));
      await DailyActivity.findOneAndUpdate(
        { userId: req.user._id, dateKey: todayKey },
        { $inc: { minutesWatched: addedMinutes } },
        { upsert: true, new: true }
      );
    }

    if (reachedCompletion) {
      const completedSet = new Set(
        (enrollment.completedLessons || []).map((id) => id.toString())
      );
      if (mongoose.Types.ObjectId.isValid(lessonId)) {
        completedSet.add(String(lessonId));
        enrollment.completedLessons = Array.from(completedSet).map(
          (id) => new mongoose.Types.ObjectId(id)
        );
      }

      const completedCount = await LectureProgress.countDocuments({
        userId: req.user._id,
        courseId: course._id,
        completed: true,
      });
      const totalLessons = allLessonIds.length || 1;
      const pct = Math.min(100, Math.round((completedCount / totalLessons) * 100));
      enrollment.progressPercent = pct;
      enrollment.status =
        pct >= 100 ? ENROLLMENT_STATUS.COMPLETED : ENROLLMENT_STATUS.IN_PROGRESS;
      await enrollment.save();
    }

    const completedRecords = await LectureProgress.find({
      userId: req.user._id,
      courseId: course._id,
      completed: true,
    })
      .select('lessonId')
      .lean();
    const completedIdSet = new Set([
      ...completedRecords.map((r) => String(r.lessonId)),
      ...(enrollment.completedLessons || []).map((id) => id.toString()),
    ]);
    const completedLessonIds = Array.from(completedIdSet);
    const totalLessons = allLessonIds.length;
    const completedCount = completedLessonIds.length;
    const isExamUnlocked = totalLessons === 0 || completedCount >= totalLessons;

    const certificate = reachedCompletion
      ? await evaluateAndIssueCertificate(req.user._id, course._id)
      : null;
    const certStatus = await getCertificateStatus(req.user._id, course._id);

    const activities = await DailyActivity.find({
      userId: req.user._id,
      $or: [{ minutesWatched: { $gt: 0 } }, { questionsAttempted: { $gt: 0 } }],
    })
      .select('dateKey')
      .lean();

    return ApiResponse.success(res, {
      progress: progress.toJSON(),
      enrollment: enrollment.toJSON(),
      completedLessonIds,
      completedCount,
      totalLessons,
      isExamUnlocked,
      certificate,
      certificateEligibility: {
        eligible: certStatus.eligible,
        allLessonsCompleted: certStatus.allLessonsCompleted,
        lessonsCompleted: certStatus.lessonsCompleted,
        totalLessons: certStatus.totalLessons,
        bestScore: certStatus.bestScore,
        requiredScore: certStatus.requiredScore,
      },
      streakDays: activities.length,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyCertificates(req, res, next) {
  try {
    const certificates = await Certificate.find({
      userId: req.user._id,
      scorePercentage: { $gte: 80 },
    }).sort({ issuedAt: -1 });
    return ApiResponse.success(res, {
      certificates: certificates.map((c) => c.toJSON()),
    });
  } catch (error) {
    next(error);
  }
}

export async function getCourseCertificateStatus(req, res, next) {
  try {
    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }
    const status = await getCertificateStatus(req.user._id, courseId);
    return ApiResponse.success(res, {
      status: {
        eligible: status.eligible,
        allLessonsCompleted: status.allLessonsCompleted,
        lessonsCompleted: status.lessonsCompleted,
        totalLessons: status.totalLessons,
        bestScore: status.bestScore,
        requiredScore: status.requiredScore,
        certificate: status.certificate,
      },
    });
  } catch (error) {
    next(error);
  }
}

export const traineeSignatureSchema = z
  .object({
    traineeSignature: z
      .string()
      .trim()
      .min(2, 'Signature must be at least 2 characters')
      .max(80, 'Signature must be at most 80 characters'),
  })
  .strict();

export async function updateCertificateSignature(req, res, next) {
  try {
    const { courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }
    const status = await getCertificateStatus(req.user._id, courseId);
    if (!status.eligible || !status.certificate) {
      throw ApiError.forbidden(
        'Complete all course modules and pass the exam with at least 80% first'
      );
    }
    const cert = await Certificate.findOneAndUpdate(
      { userId: req.user._id, courseId },
      { $set: { traineeSignature: req.body.traineeSignature } },
      { new: true }
    );
    if (!cert) {
      throw ApiError.notFound('Certificate not found for this course');
    }
    return ApiResponse.success(res, { certificate: cert.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function getLessonNote(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const { course } = await requireEnrolledCourse(courseId, req.user._id);
    const note = await LessonNote.findOne({
      userId: req.user._id,
      courseId: course._id,
      lessonId: String(lessonId),
    });
    return ApiResponse.success(res, {
      note: note ? note.toJSON() : { lessonId: String(lessonId), content: '' },
    });
  } catch (error) {
    next(error);
  }
}

export async function upsertLessonNote(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const { course } = await requireEnrolledCourse(courseId, req.user._id);
    const note = await LessonNote.findOneAndUpdate(
      { userId: req.user._id, courseId: course._id, lessonId: String(lessonId) },
      { $set: { content: req.body.content } },
      { upsert: true, new: true }
    );
    return ApiResponse.success(res, { note: note.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function getLessonRating(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const { course } = await requireEnrolledCourse(courseId, req.user._id);
    const rating = await LessonRating.findOne({
      userId: req.user._id,
      courseId: course._id,
      lessonId: String(lessonId),
    });
    return ApiResponse.success(res, { rating: rating ? rating.toJSON() : null });
  } catch (error) {
    next(error);
  }
}

export async function upsertLessonRating(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const { course } = await requireEnrolledCourse(courseId, req.user._id);
    const rating = await LessonRating.findOneAndUpdate(
      { userId: req.user._id, courseId: course._id, lessonId: String(lessonId) },
      { $set: { rating: req.body.rating, comment: req.body.comment || '' } },
      { upsert: true, new: true }
    );
    return ApiResponse.success(res, { rating: rating.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function recordCourseWatchProgress(req, res, next) {
  try {
    const { courseId } = req.params;
    await requireEnrolledCourse(courseId, req.user._id);

    const watchedSeconds = Math.max(1, Number(req.body?.watchedSeconds || 60));
    const addedMinutes = Math.max(1, Math.round(watchedSeconds / 60));
    const todayKey = new Date().toISOString().slice(0, 10);

    const todayActivity = await DailyActivity.findOneAndUpdate(
      { userId: req.user._id, dateKey: todayKey },
      { $inc: { minutesWatched: addedMinutes } },
      { upsert: true, new: true }
    );

    const activities = await DailyActivity.find({
      userId: req.user._id,
      $or: [{ minutesWatched: { $gt: 0 } }, { questionsAttempted: { $gt: 0 } }],
    })
      .select('dateKey')
      .lean();

    return ApiResponse.success(res, {
      streakDays: activities.length,
      todayMinutesWatched: todayActivity?.minutesWatched ?? addedMinutes,
    });
  } catch (error) {
    next(error);
  }
}
