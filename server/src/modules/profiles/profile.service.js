import mongoose from 'mongoose';
import sharp from 'sharp';
import { COURSE_STATUS, ROLES } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Certificate } from '../../models/certificate.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { TraineeCompetency } from '../../models/traineeCompetency.model.js';
import {
  AssignmentSubmission,
  DailyActivity,
  LectureProgress,
  LessonRating,
} from '../../models/traineePortal.models.js';
import { putObject, deleteObject } from '../../services/objectStorage.service.js';
import { ApiError } from '../../utils/ApiError.js';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export function computeCompleteness(user) {
  const checks = [
    { key: 'photo', label: 'Profile photo', met: Boolean(user.photoUrl || user.photoObjectKey) },
    {
      key: 'headline',
      label: 'Headline',
      met: Boolean(user.headline && user.headline.trim().length > 0),
    },
    {
      key: 'about',
      label: 'About Me (at least 50 characters)',
      met: Boolean(user.bio && user.bio.trim().length >= 50),
    },
    {
      key: 'skills',
      label: 'At least 3 skills',
      met: Array.isArray(user.skills) && user.skills.length >= 3,
    },
    {
      key: 'language',
      label: 'At least 1 language',
      met: Array.isArray(user.languages) && user.languages.length >= 1,
    },
    {
      key: 'background',
      label: 'At least 1 experience or education entry',
      met: (user.experience?.length || 0) >= 1 || (user.education?.length || 0) >= 1,
    },
  ];

  const completedCount = checks.filter((c) => c.met).length;
  const totalCount = checks.length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const missing = checks.filter((c) => !c.met).map(({ key, label }) => ({ key, label }));

  return { percentage, completedCount, totalCount, missing };
}

function hasValidImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return isJpeg || isPng || isWebp;
}

export async function processAndStoreProfilePhoto(file) {
  if (!file || !file.buffer) {
    throw ApiError.badRequest('Please select an image file to upload.');
  }
  if (file.size > MAX_PHOTO_BYTES || file.buffer.length > MAX_PHOTO_BYTES) {
    throw ApiError.badRequest('Profile photo must be 3 MB or smaller.');
  }
  if (!hasValidImageMagicBytes(file.buffer)) {
    throw ApiError.badRequest('Unsupported or corrupted image file. Use JPG, PNG, or WebP.');
  }

  let metadata;
  try {
    metadata = await sharp(file.buffer).metadata();
  } catch {
    throw ApiError.badRequest('Unsupported or corrupted image file. Use JPG, PNG, or WebP.');
  }

  if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
    throw ApiError.badRequest('Only JPG, PNG, or WebP images are allowed.');
  }

  const processedBuffer = await sharp(file.buffer)
    .rotate()
    .resize({ width: 640, height: 800, fit: 'cover', position: 'centre' })
    .webp({ quality: 82 })
    .toBuffer();

  const { objectKey } = await putObject({
    buffer: processedBuffer,
    contentType: 'image/webp',
    originalName: 'profile.webp',
    prefix: 'profiles',
  });

  const uuid = objectKey.replace(/^profiles\//, '');
  return {
    photoObjectKey: objectKey,
    photoUrl: `/api/v1/profiles/photos/${uuid}`,
  };
}

export async function removeStoredPhoto(photoObjectKey) {
  if (photoObjectKey) {
    await deleteObject(photoObjectKey);
  }
}

const MAX_SIGNATURE_BYTES = 2 * 1024 * 1024;

export async function processAndStoreSignature(file) {
  if (!file || !file.buffer) {
    throw ApiError.badRequest('Please select a signature image to upload.');
  }
  if (file.size > MAX_SIGNATURE_BYTES || file.buffer.length > MAX_SIGNATURE_BYTES) {
    throw ApiError.badRequest('Signature image must be 2 MB or smaller.');
  }
  if (!hasValidImageMagicBytes(file.buffer)) {
    throw ApiError.badRequest('Unsupported or corrupted image file. Use JPG, PNG, or WebP.');
  }

  let metadata;
  try {
    metadata = await sharp(file.buffer).metadata();
  } catch {
    throw ApiError.badRequest('Unsupported or corrupted image file. Use JPG, PNG, or WebP.');
  }

  if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
    throw ApiError.badRequest('Only JPG, PNG, or WebP images are allowed.');
  }

  const processedBuffer = await sharp(file.buffer)
    .rotate()
    .resize({ width: 400, height: 140, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();

  const { objectKey } = await putObject({
    buffer: processedBuffer,
    contentType: 'image/webp',
    originalName: 'signature.webp',
    prefix: 'signatures',
  });

  const uuid = objectKey.replace(/^signatures\//, '');
  return {
    signatureObjectKey: objectKey,
    signatureUrl: `/api/v1/profiles/signatures/${uuid}`,
  };
}

export function projectPublicProfile(user, { includeEmail = false } = {}) {
  const json = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  const projected = {
    id: String(json.id || json._id),
    firstName: json.firstName,
    lastName: json.lastName,
    role: json.role,
    headline: json.headline || null,
    photoUrl: json.photoUrl || null,
    signatureUrl: json.signatureUrl || null,
    organization: json.organization || null,
    designation: json.designation || null,
    bio: json.bio || null,
    about: json.bio || null,
    languages: Array.isArray(json.languages) ? json.languages : [],
    skills: Array.isArray(json.skills) ? json.skills : [],
    socialLinks: json.socialLinks || {},
    experience: Array.isArray(json.experience) ? json.experience : [],
    education: Array.isArray(json.education) ? json.education : [],
    officeHours: json.officeHours || null,
    showEmail: Boolean(json.showEmail),
  };

  if (includeEmail) {
    projected.email = json.email;
  }

  return projected;
}

export async function computeTrainerMetrics(trainerId) {
  const allCourses = await Course.find({ trainerId })
    .select('title slug description category difficulty duration thumbnailUrl status lessons createdAt')
    .sort({ createdAt: -1 });

  const publishedCourses = allCourses.filter((c) => c.status === COURSE_STATUS.PUBLISHED);
  const allCourseIds = allCourses.map((c) => c._id);
  const publishedCourseIds = publishedCourses.map((c) => c._id);

  const [distinctLearners, ratings, gradedSubmissions] = await Promise.all([
    publishedCourseIds.length > 0
      ? Enrollment.distinct('userId', { courseId: { $in: publishedCourseIds } })
      : Promise.resolve([]),
    allCourseIds.length > 0
      ? LessonRating.find({ courseId: { $in: allCourseIds } })
          .populate('userId', 'firstName lastName')
          .populate('courseId', 'title slug')
          .sort({ createdAt: -1 })
      : Promise.resolve([]),
    allCourseIds.length > 0
      ? AssignmentSubmission.find({
          courseId: { $in: allCourseIds },
          status: 'reviewed',
          gradedAt: { $ne: null },
        }).select('createdAt gradedAt')
      : Promise.resolve([]),
  ]);

  const ratingCount = ratings.length;
  const sumRatings = ratings.reduce((acc, r) => acc + (r.rating || 0), 0);
  const averageRating = ratingCount > 0 ? Math.round((sumRatings / ratingCount) * 10) / 10 : 0;

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of ratings) {
    const key = Math.min(5, Math.max(1, Math.round(r.rating)));
    breakdown[key] += 1;
  }

  let avgGradingMs = Infinity;
  if (gradedSubmissions.length > 0) {
    const totalMs = gradedSubmissions.reduce((acc, sub) => {
      const diff = new Date(sub.gradedAt).getTime() - new Date(sub.createdAt).getTime();
      return acc + Math.max(0, diff);
    }, 0);
    avgGradingMs = totalMs / gradedSubmissions.length;
  }

  const badges = [];
  if (ratingCount >= 10 && averageRating >= 4.5) {
    badges.push({ key: 'top_rated', title: 'Top rated', subtitle: '4.5+ AVG RATING' });
  }
  if (gradedSubmissions.length >= 5 && avgGradingMs <= THREE_DAYS_MS) {
    badges.push({ key: 'quick_reviewer', title: 'Quick reviewer', subtitle: 'FAST FEEDBACK' });
  }
  if (publishedCourses.length >= 1) {
    badges.push({ key: 'course_creator', title: 'Course creator', subtitle: 'PUBLISHED AUTHOR' });
  }

  const reviewItems = ratings.map((r) => {
    const first = r.userId?.firstName || 'Learner';
    const last = r.userId?.lastName || '';
    const lastInitial = last ? `${last.charAt(0).toUpperCase()}.` : '';
    return {
      id: String(r._id),
      reviewerName: lastInitial ? `${first} ${lastInitial}` : first,
      courseTitle: r.courseId?.title || 'Course',
      courseSlug: r.courseId?.slug || null,
      rating: r.rating,
      comment: r.comment || '',
      createdAt: r.createdAt,
    };
  });

  return {
    stats: {
      coursesCount: publishedCourses.length,
      learnersCount: distinctLearners.length,
      averageRating,
      ratingCount,
    },
    badges,
    courses: publishedCourses.map((c) => c.toJSON()),
    reviews: {
      averageRating,
      totalCount: ratingCount,
      breakdown,
      items: reviewItems,
    },
  };
}

export async function computeTraineeMetrics(
  traineeId,
  { scopeTrainerId = null, includeCertificates = true, shareProgress = true } = {}
) {
  const [enrollments, completedLessonsCount, activities, competencyRecords, issuedCertificates] =
    await Promise.all([
      Enrollment.find({ userId: traineeId })
        .populate('courseId', 'title slug category trainerId thumbnailUrl lessons')
        .sort({ updatedAt: -1 }),
      LectureProgress.countDocuments({ userId: traineeId, completed: true }),
      DailyActivity.find({
        userId: traineeId,
        $or: [{ minutesWatched: { $gt: 0 } }, { questionsAttempted: { $gt: 0 } }],
      }).select('dateKey'),
      TraineeCompetency.find({ userId: traineeId }).populate(
        'competencyId',
        'name category targetLevel'
      ),
      Certificate.find({ userId: traineeId }).sort({ issuedAt: -1 }),
    ]);

  const completedEnrollments = enrollments.filter(
    (e) => e.status === 'completed' || e.progressPercent >= 100
  );
  const dayStreak = activities.length;
  const hasGapClosed = competencyRecords.some(
    (tc) => tc.competencyId && tc.currentLevel >= tc.competencyId.targetLevel
  );

  const badges = [];
  if (dayStreak >= 7) {
    badges.push({ key: 'day_streak', title: 'Day streak', subtitle: `${dayStreak} DAYS` });
  }
  if (hasGapClosed) {
    badges.push({ key: 'gap_closed', title: 'Gap closed', subtitle: 'TARGET MET' });
  }
  if (completedEnrollments.length >= 1) {
    badges.push({ key: 'course_finisher', title: 'Course finisher', subtitle: 'COMPLETED' });
    badges.push({ key: 'certified', title: 'Certified', subtitle: 'VERIFIED' });
  }

  let learning = [];
  let competencySkills = null;

  if (shareProgress) {
    const filteredEnrollments = scopeTrainerId
      ? enrollments.filter(
          (e) => e.courseId?.trainerId && String(e.courseId.trainerId) === String(scopeTrainerId)
        )
      : enrollments;

    learning = filteredEnrollments
      .filter((e) => e.courseId)
      .map((e) => ({
        enrollmentId: String(e._id),
        courseId: String(e.courseId._id),
        courseTitle: e.courseId.title,
        courseSlug: e.courseId.slug || null,
        category: e.courseId.category,
        status: e.status,
        progressPercent: e.progressPercent ?? 0,
        updatedAt: e.updatedAt,
      }));

    const validCompetencies = competencyRecords.filter((tc) => tc.competencyId);
    const items = validCompetencies.map((tc) => ({
      id: String(tc._id),
      competencyId: String(tc.competencyId._id),
      name: tc.competencyId.name,
      category: tc.competencyId.category,
      currentLevel: tc.currentLevel,
      targetLevel: tc.competencyId.targetLevel,
      gap: Math.max(0, tc.competencyId.targetLevel - tc.currentLevel),
    }));
    const openGapsCount = items.filter((item) => item.gap > 0).length;
    competencySkills = { items, openGapsCount };
  }

  const result = {
    stats: {
      coursesCompleted: completedEnrollments.length,
      lessonsCompleted: completedLessonsCount,
      dayStreak,
    },
    badges,
    learning,
    competencySkills,
  };

  if (includeCertificates) {
    if (issuedCertificates.length > 0) {
      result.certificates = issuedCertificates.map((c) => c.toJSON());
    } else {
      result.certificates = completedEnrollments
        .filter((e) => e.courseId)
        .map((e) => ({
          id: String(e._id),
          courseId: String(e.courseId._id),
          courseTitle: e.courseId.title,
          courseSlug: e.courseId.slug || null,
          issuedAt: e.updatedAt,
        }));
    }
  }

  return result;
}

export async function isTrainerOfTrainee(trainerId, traineeId) {
  const trainerCourseIds = await Course.find({ trainerId }).distinct('_id');
  if (trainerCourseIds.length === 0) return false;
  const enrollment = await Enrollment.exists({
    userId: traineeId,
    courseId: { $in: trainerCourseIds },
  });
  return Boolean(enrollment);
}

export function assertValidObjectId(id, label = 'ID') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid ${label}`);
  }
}

export async function buildMyProfilePayload(user) {
  const json = user.toJSON();
  const completeness = computeCompleteness(user);
  let roleMetrics = { stats: {}, badges: [] };

  if (user.role === ROLES.TRAINER) {
    roleMetrics = await computeTrainerMetrics(user._id);
  } else if (user.role === ROLES.TRAINEE) {
    roleMetrics = await computeTraineeMetrics(user._id, {
      includeCertificates: true,
      shareProgress: true,
    });
  }

  return {
    ...json,
    about: json.bio || null,
    completeness,
    ...roleMetrics,
  };
}
