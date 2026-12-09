import mongoose from 'mongoose';
import { ASSESSMENT_STATUS, ENROLLMENT_STATUS, ROLES } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { Assessment } from '../../models/assessment.model.js';
import { AssessmentAttempt } from '../../models/assessmentAttempt.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

export async function createCourseAssessment(req, res, next) {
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
    const isOwner = course.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only create assessments for your own courses');
    }

    const assessment = await Assessment.create({
      ...req.body,
      courseId: course._id,
      trainerId: req.user._id,
      status: req.body.status || ASSESSMENT_STATUS.ACTIVE,
    });

    return ApiResponse.created(res, { assessment: assessment.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function getCourseAssessments(req, res, next) {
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
        throw ApiError.forbidden('You must be enrolled in this course to view assessments');
      }
    }

    const query = { courseId: course._id };
    if (!isAdmin && !isOwner) {
      query.status = ASSESSMENT_STATUS.ACTIVE;
    }

    const assessments = await Assessment.find(query).sort({ createdAt: -1 });

    // Strip correctOptionIndex when returning to trainees
    const sanitized = assessments.map((doc) => {
      const obj = doc.toJSON();
      if (!isAdmin && !isOwner && Array.isArray(obj.questions)) {
        obj.questions = obj.questions.map(({ correctOptionIndex: _omit, ...rest }) => ({
          ...rest,
          id: rest._id || rest.id,
        }));
      }
      return obj;
    });

    return ApiResponse.success(res, { assessments: sanitized });
  } catch (error) {
    next(error);
  }
}

export async function submitAssessment(req, res, next) {
  try {
    const { id: assessmentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      throw ApiError.badRequest('Invalid assessment ID');
    }

    const assessment = await Assessment.findById(assessmentId);
    if (!assessment || assessment.status !== ASSESSMENT_STATUS.ACTIVE) {
      throw ApiError.notFound('Active assessment not found');
    }

    const enrollment = await Enrollment.findOne({
      userId: req.user._id,
      courseId: assessment.courseId,
      status: {
        $in: [
          ENROLLMENT_STATUS.ENROLLED,
          ENROLLMENT_STATUS.IN_PROGRESS,
          ENROLLMENT_STATUS.COMPLETED,
        ],
      },
    });
    if (!enrollment) {
      throw ApiError.forbidden('You must be enrolled in this course to submit an assessment');
    }

    const answerMap = new Map(
      req.body.answers.map((a) => [String(a.questionId), a.selectedOptionIndex])
    );

    let totalWeight = 0;
    let earnedWeight = 0;
    const gradedAnswers = [];
    const breakdown = [];

    for (const q of assessment.questions) {
      const qId = String(q._id);
      const weight = q.weight || 1;
      totalWeight += weight;

      const selectedOptionIndex = answerMap.has(qId) ? answerMap.get(qId) : -1;
      const isCorrect = selectedOptionIndex === q.correctOptionIndex;

      if (isCorrect) {
        earnedWeight += weight;
      }

      if (selectedOptionIndex >= 0) {
        gradedAnswers.push({
          questionId: q._id,
          selectedOptionIndex,
          isCorrect,
        });
      }

      breakdown.push({
        questionId: qId,
        competencyTag: q.competencyTag,
        isCorrect,
        weight,
      });
    }

    const score = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
    const passed = score >= assessment.passingScore;

    const attempt = await AssessmentAttempt.create({
      assessmentId: assessment._id,
      userId: req.user._id,
      courseId: assessment.courseId,
      answers: gradedAnswers,
      score,
      passed,
      submittedAt: new Date(),
    });

    return ApiResponse.created(res, {
      attempt: attempt.toJSON(),
      score,
      passed,
      breakdown,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyAssessmentAttempts(req, res, next) {
  try {
    const { id: assessmentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(assessmentId)) {
      throw ApiError.badRequest('Invalid assessment ID');
    }

    const attempts = await AssessmentAttempt.find({
      assessmentId,
      userId: req.user._id,
    }).sort({ submittedAt: -1 });

    return ApiResponse.success(res, { attempts });
  } catch (error) {
    next(error);
  }
}
