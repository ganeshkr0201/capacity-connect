import { COURSE_STATUS } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { AssignmentSubmission, LessonRating } from '../../models/traineePortal.models.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export async function getTrainerOverview(req, res, next) {
  try {
    const trainerCourses = await Course.find({ trainerId: req.user._id })
      .select('title status createdAt')
      .lean();

    const courseIds = trainerCourses.map((c) => c._id);
    const courseTitleById = new Map(trainerCourses.map((c) => [c._id.toString(), c.title]));

    const totalCourses = trainerCourses.length;
    const publishedCourses = trainerCourses.filter(
      (c) => c.status === COURSE_STATUS.PUBLISHED
    ).length;

    if (courseIds.length === 0) {
      return ApiResponse.success(res, {
        stats: {
          totalCourses: 0,
          publishedCourses: 0,
          enrolledTrainees: 0,
          submissionsToReview: 0,
          averageRating: 0,
        },
        recentActivity: [],
      });
    }

    const [
      enrolledTrainees,
      submissionsToReview,
      ratingStats,
      recentSubmissions,
      recentEnrollments,
    ] = await Promise.all([
      Enrollment.countDocuments({ courseId: { $in: courseIds } }),
      AssignmentSubmission.countDocuments({
        courseId: { $in: courseIds },
        status: 'awaiting_review',
      }),
      LessonRating.aggregate([
        { $match: { courseId: { $in: courseIds } } },
        { $group: { _id: null, avg: { $avg: '$rating' } } },
      ]),
      AssignmentSubmission.find({ courseId: { $in: courseIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('userId', 'firstName lastName email')
        .lean(),
      Enrollment.find({ courseId: { $in: courseIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('userId', 'firstName lastName email')
        .lean(),
    ]);

    const averageRating =
      ratingStats.length > 0 && typeof ratingStats[0].avg === 'number'
        ? Math.round(ratingStats[0].avg * 10) / 10
        : 0;

    const activity = [
      ...recentSubmissions.map((sub) => {
        const traineeName = sub.userId
          ? [sub.userId.firstName, sub.userId.lastName].filter(Boolean).join(' ') ||
            sub.userId.email
          : 'Trainee';
        return {
          id: `sub-${sub._id}`,
          type: 'submission',
          title: `${traineeName} submitted ${sub.fileName}`,
          subtitle: courseTitleById.get(sub.courseId.toString()) || 'Course assignment',
          createdAt: sub.createdAt,
        };
      }),
      ...recentEnrollments.map((enr) => {
        const traineeName = enr.userId
          ? [enr.userId.firstName, enr.userId.lastName].filter(Boolean).join(' ') ||
            enr.userId.email
          : 'Trainee';
        return {
          id: `enr-${enr._id}`,
          type: 'enrollment',
          title: `${traineeName} enrolled`,
          subtitle: courseTitleById.get(enr.courseId.toString()) || 'Course',
          createdAt: enr.createdAt,
        };
      }),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    return ApiResponse.success(res, {
      stats: {
        totalCourses,
        publishedCourses,
        enrolledTrainees,
        submissionsToReview,
        averageRating,
      },
      recentActivity: activity,
    });
  } catch (error) {
    next(error);
  }
}
