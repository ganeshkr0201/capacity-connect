import crypto from 'crypto';
import { ENROLLMENT_STATUS } from '@capacity-connect/shared';
import { AssessmentAttempt } from '../models/assessmentAttempt.model.js';
import { Certificate } from '../models/certificate.model.js';
import { Course } from '../models/course.model.js';
import { Enrollment } from '../models/enrollment.model.js';
import { LectureProgress } from '../models/traineePortal.models.js';
import { User } from '../models/user.model.js';

export const CERTIFICATE_PASS_THRESHOLD = 80;

function extractLessonIds(course) {
  const ids = [];
  if (Array.isArray(course?.phases)) {
    for (const phase of course.phases) {
      for (const mod of phase?.modules || []) {
        for (const lec of mod?.lectures || []) {
          const id = lec?.id || lec?._id;
          if (id) ids.push(String(id));
        }
      }
    }
  }
  if (ids.length === 0 && Array.isArray(course?.lessons)) {
    for (const lesson of course.lessons) {
      const id = lesson?._id || lesson?.id;
      if (id) ids.push(String(id));
    }
  }
  return ids;
}

export async function getCertificateStatus(userId, courseId) {
  const [course, enrollment, completedLessonsCount, passingAttempt, existingCert] =
    await Promise.all([
      Course.findById(courseId).populate('trainerId', 'firstName lastName designation signatureUrl'),
      Enrollment.findOne({ userId, courseId }),
      LectureProgress.countDocuments({ userId, courseId, completed: true }),
      AssessmentAttempt.findOne({
        userId,
        courseId,
        passed: true,
        score: { $gte: CERTIFICATE_PASS_THRESHOLD },
      }).sort({ score: -1, submittedAt: -1 }),
      Certificate.findOne({ userId, courseId }),
    ]);

  if (!course) {
    return {
      eligible: false,
      lessonsCompleted: 0,
      totalLessons: 0,
      bestScore: null,
      requiredScore: CERTIFICATE_PASS_THRESHOLD,
      certificate: null,
    };
  }

  const totalLessons = extractLessonIds(course).length;
  const lessonsCompleted = Math.max(
    completedLessonsCount,
    enrollment?.completedLessons?.length || 0
  );
  const allLessonsCompleted =
    enrollment?.status === ENROLLMENT_STATUS.COMPLETED ||
    (enrollment?.progressPercent ?? 0) >= 100 ||
    (totalLessons > 0 && lessonsCompleted >= totalLessons);

  const bestScore = passingAttempt?.score ?? null;
  const scoreMet = typeof bestScore === 'number' && bestScore >= CERTIFICATE_PASS_THRESHOLD;
  const eligible = Boolean(allLessonsCompleted && scoreMet);

  return {
    eligible,
    allLessonsCompleted,
    lessonsCompleted,
    totalLessons,
    bestScore,
    requiredScore: CERTIFICATE_PASS_THRESHOLD,
    course,
    passingAttempt,
    certificate: eligible && existingCert ? existingCert.toJSON() : null,
  };
}

export async function evaluateAndIssueCertificate(userId, courseId) {
  const status = await getCertificateStatus(userId, courseId);
  if (status.certificate) {
    return status.certificate;
  }
  if (!status.eligible || !status.course || !status.passingAttempt) {
    return null;
  }

  const trainee = await User.findById(userId).select('firstName lastName');
  const traineeName =
    [trainee?.firstName, trainee?.lastName].filter(Boolean).join(' ') || 'Learner';

  const trainer = status.course.trainerId;
  const trainerName =
    [trainer?.firstName, trainer?.lastName].filter(Boolean).join(' ') ||
    'Capacity Connect Instructor';
  const trainerSignature = trainer?.designation
    ? `${trainerName} (${trainer.designation})`
    : trainerName;

  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  const certificateCode = `CC-${year}-${suffix}`;

  const created = await Certificate.findOneAndUpdate(
    { userId, courseId },
    {
      $setOnInsert: {
        userId,
        courseId,
        assessmentId: status.passingAttempt.assessmentId,
        certificateCode,
        traineeName,
        courseTitle: status.course.title,
        trainerName,
        trainerSignature,
        trainerSignatureUrl: trainer?.signatureUrl || null,
        traineeSignature: traineeName,
        scorePercentage: status.bestScore,
        issuedAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  return created.toJSON();
}
