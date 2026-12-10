import mongoose from 'mongoose';
import { z } from 'zod';
import {
  Category,
  SupportTicket,
  CallbackRequest,
  PortalEvent,
  DailyActivity,
  NewsItem,
  Testimonial,
} from '../../models/traineePortal.models.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { logger } from '../../config/logger.js';
import { sendSupportNotificationEmail } from '../../services/mail.service.js';

export const createTicketSchema = z
  .object({
    subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
  })
  .strict();

export const createCallbackSchema = z
  .object({
    phone: z.string().trim().min(7, 'Please provide a valid phone number').max(30),
    notes: z.string().trim().max(1000).optional(),
    courseId: z.string().trim().optional().nullable(),
  })
  .strict();

export async function getExploreMeta(_req, res, next) {
  try {
    const [categories, masterclass, testimonials] = await Promise.all([
      Category.find({}).sort({ name: 1 }),
      PortalEvent.findOne({ type: 'masterclass' }).sort({ createdAt: -1 }),
      Testimonial.find({}).sort({ createdAt: -1 }).limit(4),
    ]);

    return ApiResponse.success(res, {
      categories: categories.map((c) => c.name),
      masterclass: masterclass ? masterclass.toJSON() : null,
      testimonials,
      counsellorPhone: '+91 6205106008',
    });
  } catch (error) {
    next(error);
  }
}

export async function getOverviewMeta(req, res, next) {
  try {
    const todayKey = new Date().toISOString().slice(0, 10);
    const [activities, news] = await Promise.all([
      DailyActivity.find({ userId: req.user._id }).sort({ dateKey: -1 }).limit(60),
      NewsItem.find({}).sort({ publishedAt: -1 }).limit(5),
    ]);

    const todayActivity = activities.find((a) => a.dateKey === todayKey);
    const activeDates = activities
      .filter((a) => a.minutesWatched > 0 || a.questionsAttempted > 0)
      .map((a) => a.dateKey);

    return ApiResponse.success(res, {
      streakDays: activeDates.length,
      todayMinutesWatched: todayActivity?.minutesWatched ?? 0,
      todayQuestionsAttempted: todayActivity?.questionsAttempted ?? 0,
      activeDates,
      banners: [
        {
          id: 'banner-1',
          title: 'Build Verified Competencies',
          subtitle: 'Complete modules and stage-wise assessments to earn your certificate.',
        },
        {
          id: 'banner-2',
          title: 'Live Mentor Doubt Sessions',
          subtitle: 'Join scheduled livestreams and ask questions directly in-portal.',
        },
      ],
      news,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUpcomingEvents(req, res, next) {
  try {
    const events = await PortalEvent.find({ registeredUserIds: req.user._id }).sort({
      createdAt: -1,
    });
    return ApiResponse.success(res, { events });
  } catch (error) {
    next(error);
  }
}

export async function registerForEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid event ID');
    }

    const event = await PortalEvent.findByIdAndUpdate(
      id,
      { $addToSet: { registeredUserIds: req.user._id } },
      { new: true }
    );
    if (!event) {
      throw ApiError.notFound('Event not found');
    }

    return ApiResponse.success(res, { event });
  } catch (error) {
    next(error);
  }
}

export async function listMyTickets(req, res, next) {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return ApiResponse.success(res, { tickets });
  } catch (error) {
    next(error);
  }
}

export async function createTicket(req, res, next) {
  try {
    const ticket = await SupportTicket.create({
      userId: req.user._id,
      subject: req.body.subject,
      description: req.body.description,
    });

    try {
      await sendSupportNotificationEmail({
        type: 'ticket',
        ticketId: ticket.id || ticket._id?.toString(),
        user: req.user,
        subject: ticket.subject,
        description: ticket.description,
      });
    } catch (mailErr) {
      logger.warn(`Support ticket email notification failed: ${mailErr.message}`);
    }

    return ApiResponse.created(res, { ticket });
  } catch (error) {
    next(error);
  }
}

export async function createCallback(req, res, next) {
  try {
    const { phone, notes, courseId } = req.body;
    const validCourseId =
      courseId && mongoose.Types.ObjectId.isValid(courseId) ? courseId : null;

    const callback = await CallbackRequest.create({
      userId: req.user._id,
      courseId: validCourseId,
      phone,
      notes: notes || '',
    });

    try {
      await sendSupportNotificationEmail({
        type: 'callback',
        ticketId: callback.id || callback._id?.toString(),
        user: req.user,
        phone: callback.phone,
        notes: callback.notes,
      });
    } catch (mailErr) {
      logger.warn(`Callback email notification failed: ${mailErr.message}`);
    }

    return ApiResponse.created(res, { callback });
  } catch (error) {
    next(error);
  }
}
