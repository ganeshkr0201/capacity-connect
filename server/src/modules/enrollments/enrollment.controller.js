import mongoose from 'mongoose';
import { COURSE_STATUS, ENROLLMENT_STATUS } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

export async function enrollInCourse(req, res, next) {
  try {
    const { id: courseId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const course = await Course.findById(courseId);
    if (!course || course.status !== COURSE_STATUS.PUBLISHED) {
      throw ApiError.notFound('Published course not found');
    }

    const existing = await Enrollment.findOne({
      userId: req.user._id,
      courseId: course._id,
    });

    if (existing) {
      const liveCount = await Enrollment.countDocuments({ courseId: course._id });
      return ApiResponse.success(res, {
        enrollment: existing.toJSON(),
        alreadyEnrolled: true,
        enrolledCount: liveCount,
      });
    }

    const enrollment = await Enrollment.create({
      userId: req.user._id,
      courseId: course._id,
      status: ENROLLMENT_STATUS.ENROLLED,
      completedLessons: [],
      progressPercent: 0,
    });

    const liveCount = await Enrollment.countDocuments({ courseId: course._id });
    await Course.updateOne({ _id: course._id }, { $set: { enrolledCount: liveCount } });

    return ApiResponse.created(res, {
      enrollment: enrollment.toJSON(),
      alreadyEnrolled: false,
      enrolledCount: liveCount,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyEnrollments(req, res, next) {
  try {
    const enrollments = await Enrollment.find({ userId: req.user._id })
      .populate('courseId', 'title slug thumbnailUrl description category difficulty status lessons phases')
      .sort({ updatedAt: -1 });

    return ApiResponse.success(res, { enrollments });
  } catch (error) {
    next(error);
  }
}

export async function updateLessonProgress(req, res, next) {
  try {
    const { courseId, lessonId } = req.params;
    const { completed } = req.body;

    if (!mongoose.Types.ObjectId.isValid(courseId) || !mongoose.Types.ObjectId.isValid(lessonId)) {
      throw ApiError.badRequest('Invalid course or lesson ID');
    }

    const [course, enrollment] = await Promise.all([
      Course.findById(courseId),
      Enrollment.findOne({ userId: req.user._id, courseId }),
    ]);

    if (!course) {
      throw ApiError.notFound('Course not found');
    }
    if (!enrollment) {
      throw ApiError.notFound('Enrollment not found for this course');
    }

    const lesson = course.lessons.id(lessonId);
    if (!lesson) {
      throw ApiError.notFound('Lesson not found in course');
    }

    const completedSet = new Set(enrollment.completedLessons.map((id) => id.toString()));
    if (completed) {
      completedSet.add(lessonId.toString());
    } else {
      completedSet.delete(lessonId.toString());
    }

    enrollment.completedLessons = Array.from(completedSet).map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    const totalLessons = course.lessons.length || 1;
    const progressPercent = Math.round((enrollment.completedLessons.length / totalLessons) * 100);
    enrollment.progressPercent = progressPercent;

    if (progressPercent === 100) {
      enrollment.status = ENROLLMENT_STATUS.COMPLETED;
    } else if (enrollment.completedLessons.length > 0) {
      enrollment.status = ENROLLMENT_STATUS.IN_PROGRESS;
    } else {
      enrollment.status = ENROLLMENT_STATUS.ENROLLED;
    }

    await enrollment.save();

    return ApiResponse.success(res, { enrollment: enrollment.toJSON() });
  } catch (error) {
    next(error);
  }
}
