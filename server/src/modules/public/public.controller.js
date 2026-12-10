import mongoose from 'mongoose';
import { COURSE_STATUS, ROLES, USER_STATUS, formatCategoryTitle } from '@capacity-connect/shared';
import { User } from '../../models/user.model.js';
import { Course } from '../../models/course.model.js';
import { Assessment } from '../../models/assessment.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { PublicCallbackRequest } from '../../models/callbackRequest.model.js';
import { SupportTicket } from '../../models/traineePortal.models.js';
import { logger } from '../../config/logger.js';
import { sendSupportNotificationEmail } from '../../services/mail.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { resolveCategoryIconWithFallback } from '../../utils/categoryIconResolver.js';

function slugifyCategory(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getLandingStats(_req, res, next) {
  try {
    const publishedCourses = await Course.find({
      status: COURSE_STATUS.PUBLISHED,
      isSampleData: { $ne: true },
    })
      .select('_id category skills tools')
      .lean();

    const categoryMap = new Map();
    const uniqueSkills = new Set();
    const publishedCourseIds = [];

    for (const course of publishedCourses) {
      publishedCourseIds.push(course._id);
      const rawCategory = formatCategoryTitle(course.category);
      if (!rawCategory) continue;

      const key = rawCategory.toLowerCase();
      if (!categoryMap.has(key)) {
        categoryMap.set(key, {
          id: slugifyCategory(rawCategory) || key,
          title: rawCategory,
          courseCount: 0,
          chipSet: new Set(),
        });
      }

      const entry = categoryMap.get(key);
      entry.courseCount += 1;

      const courseSkills = Array.isArray(course.skills) && course.skills.length > 0
        ? course.skills
        : Array.isArray(course.tools)
          ? course.tools
          : [];

      for (const skill of courseSkills) {
        const trimmed = String(skill || '').trim();
        if (!trimmed) continue;
        uniqueSkills.add(trimmed.toLowerCase());
        if (entry.chipSet.size < 4) {
          entry.chipSet.add(trimmed);
        }
      }
    }

    const skillCategories = await Promise.all(
      Array.from(categoryMap.values()).map(async (entry) => ({
        id: entry.id,
        title: entry.title,
        courseCount: entry.courseCount,
        chips: Array.from(entry.chipSet),
        iconUrl: await resolveCategoryIconWithFallback(entry.title),
      }))
    );

    const [assessmentsCount, enrolledTraineeIds] = await Promise.all([
      publishedCourseIds.length > 0
        ? Assessment.countDocuments({ courseId: { $in: publishedCourseIds } })
        : 0,
      Enrollment.distinct('userId'),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        skillCategories,
        metrics: {
          coursesCount: publishedCourses.length,
          assessmentsCount,
          enrolledUsersCount: enrolledTraineeIds.length,
          skillsCount: uniqueSkills.size > 0 ? uniqueSkills.size : skillCategories.length,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function requestCallback(req, res, next) {
  try {
    const { name, phone, email, notes } = req.body;
    const record = await PublicCallbackRequest.create({
      userId: req.user._id,
      name,
      phone,
      email: email || req.user.email || null,
      notes: notes || null,
      supportEmail: 'support@capacityconnect.in',
      supportPhone: '6205106008',
    });

    try {
      await sendSupportNotificationEmail({
        type: 'callback',
        ticketId: String(record._id),
        user: {
          ...(req.user.toObject ? req.user.toObject() : req.user),
          firstName: name || req.user.firstName,
          email: email || req.user.email,
        },
        phone,
        notes,
      });
    } catch (mailErr) {
      logger.warn(`Public callback notification failed: ${mailErr.message}`);
    }

    return res.status(201).json({
      success: true,
      data: {
        requestId: record._id,
        message: 'Callback request submitted. Our support team will reach out shortly.',
        supportEmail: 'support@capacityconnect.in',
        supportPhone: '6205106008',
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitContactInquiry(req, res, next) {
  try {
    const { fullName, email, phone, topic = 'General Inquiry', subject, message } = req.body;
    const normalizedSubject = (subject && subject.trim()) || `Contact Inquiry: ${topic}`;

    const ticket = await SupportTicket.create({
      userId: req.user._id,
      requesterName: fullName,
      requesterEmail: email,
      phone,
      topic,
      source: 'contact',
      subject: normalizedSubject,
      description: message,
      status: 'Open',
    });

    const referenceId = ticket.id || String(ticket._id);

    try {
      await sendSupportNotificationEmail({
        type: 'ticket',
        ticketId: referenceId,
        user: {
          ...(req.user.toObject ? req.user.toObject() : req.user),
          firstName: fullName,
          lastName: '',
          email,
        },
        subject: normalizedSubject,
        description: `Topic: ${topic}\nPhone: ${phone}\n\n${message}`,
      });
    } catch (mailErr) {
      logger.warn(`Contact inquiry email notification failed: ${mailErr.message}`);
    }

    return res.status(201).json({
      success: true,
      data: {
        ticket,
        referenceId,
        supportEmail: 'support@capacityconnect.in',
        message: `Inquiry #${referenceId} sent to support@capacityconnect.in. Our team will follow up via email or phone.`,
      },
    });
  } catch (err) {
    return next(err);
  }
}

function serializePublicTrainer(trainer, publishedCoursesCount = 0) {
  const fullName = [trainer.firstName, trainer.lastName].filter(Boolean).join(' ').trim();
  const avatar = trainer.photoUrl || null;
  return {
    id: String(trainer._id),
    name: fullName || 'Trainer',
    firstName: trainer.firstName || '',
    lastName: trainer.lastName || '',
    avatarUrl: avatar,
    profilePicture: avatar,
    photoUrl: avatar,
    headline: trainer.headline || null,
    bio: trainer.bio || null,
    skills: Array.isArray(trainer.skills) ? trainer.skills : [],
    socialLinks: trainer.socialLinks || {},
    publishedCoursesCount,
  };
}

export async function getPublicTrainers(_req, res, next) {
  try {
    const trainers = await User.find({
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    })
      .select('firstName lastName headline bio photoUrl skills socialLinks createdAt')
      .sort({ createdAt: -1 })
      .lean();

    const trainerIds = trainers.map((t) => t._id);
    const courseCounts =
      trainerIds.length > 0
        ? await Course.aggregate([
            {
              $match: {
                trainerId: { $in: trainerIds },
                status: COURSE_STATUS.PUBLISHED,
                isSampleData: { $ne: true },
              },
            },
            { $group: { _id: '$trainerId', count: { $sum: 1 } } },
          ])
        : [];

    const countByTrainerId = new Map(
      courseCounts.map((entry) => [String(entry._id), entry.count])
    );

    return res.status(200).json({
      success: true,
      data: {
        trainers: trainers.map((trainer) =>
          serializePublicTrainer(trainer, countByTrainerId.get(String(trainer._id)) || 0)
        ),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicTrainerById(req, res, next) {
  try {
    const { trainerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(trainerId)) {
      return next(ApiError.notFound('Trainer profile not found.'));
    }

    const trainer = await User.findOne({
      _id: trainerId,
      role: ROLES.TRAINER,
      status: USER_STATUS.ACTIVE,
    })
      .select(
        'firstName lastName headline bio photoUrl skills socialLinks languages experience education officeHours'
      )
      .lean();

    if (!trainer) {
      return next(ApiError.notFound('Trainer profile not found.'));
    }

    const courses = await Course.find({
      trainerId: trainer._id,
      status: COURSE_STATUS.PUBLISHED,
      isSampleData: { $ne: true },
    })
      .select('title slug category level thumbnailUrl duration')
      .sort({ createdAt: -1 })
      .lean();

    const serializedCourses = courses.map((course) => ({
      id: String(course._id),
      slug: course.slug || String(course._id),
      title: course.title,
      category: course.category || '',
      level: course.level || '',
      thumbnailUrl: course.thumbnailUrl || null,
      duration: course.duration || null,
    }));

    return res.status(200).json({
      success: true,
      data: {
        trainer: {
          ...serializePublicTrainer(trainer, serializedCourses.length),
          role: ROLES.TRAINER,
          languages: Array.isArray(trainer.languages) ? trainer.languages : [],
          experience: Array.isArray(trainer.experience) ? trainer.experience : [],
          education: Array.isArray(trainer.education) ? trainer.education : [],
          officeHours: trainer.officeHours || null,
          courses: serializedCourses,
          isOwner: false,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}
