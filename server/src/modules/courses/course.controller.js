import mongoose from 'mongoose';
import { COURSE_STATUS, ROLES, deriveCourseThumbnail } from '@capacity-connect/shared';
import { Course } from '../../models/course.model.js';
import { Enrollment } from '../../models/enrollment.model.js';
import { env } from '../../config/environment.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  return { page, limit, skip: (page - 1) * limit };
}

async function attachLiveEnrolledCounts(courses) {
  const list = Array.isArray(courses) ? courses : [courses];
  const ids = list.map((c) => c?._id).filter(Boolean);
  if (ids.length === 0) {
    return Array.isArray(courses) ? [] : courses;
  }

  const counts = await Enrollment.aggregate([
    { $match: { courseId: { $in: ids } } },
    { $group: { _id: '$courseId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((row) => [String(row._id), row.count]));

  const mapped = list.map((doc) => {
    const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
    const idStr = String(obj.id || doc._id);
    obj.enrolledCount = countMap.get(idStr) ?? 0;
    return obj;
  });

  return Array.isArray(courses) ? mapped : mapped[0];
}

function isSafeMediaUrl(rawUrl) {
  if (rawUrl === null || rawUrl === undefined || rawUrl === '') return true;
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validatePhasesUrls(phases) {
  if (!Array.isArray(phases)) return;
  for (const phase of phases) {
    for (const mod of phase?.modules || []) {
      for (const lec of mod?.lectures || []) {
        if (lec?.videoUrl && !isSafeMediaUrl(lec.videoUrl)) {
          throw ApiError.badRequest('Video URL must use https: or a safe internal path.');
        }
        for (const att of lec?.attachments || []) {
          if (att?.url && !isSafeMediaUrl(att.url)) {
            throw ApiError.badRequest('Attachment URL must use https: or a safe internal path.');
          }
        }
      }
    }
  }
}

export async function createCourse(req, res, next) {
  try {
    validatePhasesUrls(req.body.phases);
    const derivedThumb = deriveCourseThumbnail(req.body);
    const course = await Course.create({
      ...req.body,
      ...(derivedThumb && !req.body.thumbnailUrl ? { thumbnailUrl: derivedThumb } : {}),
      trainerId: req.user._id,
      status: req.body.status || COURSE_STATUS.DRAFT,
    });

    return ApiResponse.created(res, { course: course.toJSON() });
  } catch (error) {
    next(error);
  }
}

export async function getMyCourses(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { trainerId: req.user._id };

    if (req.query.status && Object.values(COURSE_STATUS).includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [courses, total] = await Promise.all([
      Course.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Course.countDocuments(filter),
    ]);

    const enrichedCourses = await attachLiveEnrolledCounts(courses);

    return ApiResponse.success(res, {
      courses: enrichedCourses,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublishedCourses(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { status: COURSE_STATUS.PUBLISHED };

    if (req.query.category && typeof req.query.category === 'string') {
      filter.category = req.query.category.trim();
    }
    if (req.query.q && typeof req.query.q === 'string' && req.query.q.trim()) {
      const escaped = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate('trainerId', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Course.countDocuments(filter),
    ]);

    const enrichedCourses = await attachLiveEnrolledCounts(courses);

    return ApiResponse.success(res, {
      courses: enrichedCourses,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCourseById(req, res, next) {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);
    const query = isObjectId ? { _id: id } : { slug: id.toLowerCase() };

    const course = await Course.findOne(query).populate('trainerId', 'firstName lastName');
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner =
      req.user.role === ROLES.TRAINER &&
      course.trainerId?._id?.toString() === req.user._id.toString();

    if (course.status !== COURSE_STATUS.PUBLISHED && !isAdmin && !isOwner) {
      throw ApiError.notFound('Course not found');
    }

    const enrichedCourse = await attachLiveEnrolledCounts(course);

    return ApiResponse.success(res, { course: enrichedCourse });
  } catch (error) {
    next(error);
  }
}

export async function updateCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const course = await Course.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = course.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only modify your own courses');
    }

    validatePhasesUrls(req.body.phases);
    Object.assign(course, req.body);
    if (req.body.phases !== undefined) {
      course.markModified('phases');
    }
    if (!course.thumbnailUrl) {
      const derivedThumb = deriveCourseThumbnail(course);
      if (derivedThumb) course.thumbnailUrl = derivedThumb;
    }
    await course.save();

    return ApiResponse.success(res, { course: course.toJSON() });
  } catch (error) {
    next(error);
  }
}

function buildFallbackCourseOverview({ title, description, category, difficulty }) {
  const levelLabel = difficulty ? `${difficulty.toLowerCase()} level` : 'structured';
  const domainLabel = category ? ` in ${category}` : '';
  const summaryContext = description?.trim()
    ? ` Building on ${description.trim().replace(/\.$/, '')}, learners`
    : ' Learners';

  const generatedDescription = `${title} is a ${levelLabel} competency-based course${domainLabel} designed to close practical skill gaps through recorded lectures, hands-on assignments, and verified assessments.${summaryContext} gain applied mastery of core workflows, architecture trade-offs, and production-ready execution.`;

  const aboutPoints = [
    {
      title: `Master ${title} Foundations`,
      description: `Build structured competency${domainLabel} with clear, step-by-step modules.`,
    },
    {
      title: 'Hands-On Practice & Rubrics',
      description: 'Apply concepts immediately through guided exercises and trainer-reviewed assignments.',
    },
    {
      title: 'Assessment Readiness (80%+ Pass)',
      description: 'Validate your understanding with stage-wise competency checks and instant feedback.',
    },
    {
      title: 'Verified Completion Credential',
      description: 'Unlock your Capacity Connect certificate once all modules and assessments are passed.',
    },
  ];

  return { generatedDescription, aboutPoints };
}

export async function generateCourseDescription(req, res, next) {
  try {
    const { title, description, category, difficulty } = req.body;
    const fallback = buildFallbackCourseOverview({ title, description, category, difficulty });

    if (process.env.NODE_ENV !== 'test' && env.GEMINI_API_KEY) {
      try {
        const prompt = `Write a concise 2-sentence course overview for "${title}" (category: ${category || 'General'}, difficulty: ${difficulty || 'beginner'}). Existing notes: ${description || 'None'}. Return plain text only.`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
            signal: controller.signal,
          }
        );
        clearTimeout(timer);
        if (resp.ok) {
          const json = await resp.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text && text.length >= 40) {
            return ApiResponse.success(res, {
              generatedDescription: text,
              aboutPoints: fallback.aboutPoints,
              source: 'gemini',
            });
          }
        }
      } catch {
        // Fall back to deterministic template below
      }
    }

    return ApiResponse.success(res, {
      ...fallback,
      source: 'template',
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest('Invalid course ID');
    }

    const course = await Course.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwner = course.trainerId.toString() === req.user._id.toString();
    if (!isAdmin && !isOwner) {
      throw ApiError.forbidden('You can only delete your own courses');
    }

    await course.deleteOne();
    return ApiResponse.success(res, { message: 'Course deleted successfully' });
  } catch (error) {
    next(error);
  }
}
