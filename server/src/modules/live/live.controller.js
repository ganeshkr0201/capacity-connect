import mongoose from 'mongoose';
import { getYouTubeThumbnailUrl, parseYouTubeUrl } from '@capacity-connect/shared';
import { LectureComment } from '../../models/lectureComment.model.js';
import { LiveChatMessage } from '../../models/liveChatMessage.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { assertCourseAccess, formatAuthorName } from './live.access.js';

export async function addRecordedLecture(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user, {
      requireManage: true,
    });

    const { title, videoUrl, durationSeconds, description } = req.body;
    course.lessons.push({
      title,
      videoUrl,
      durationSeconds: durationSeconds ?? 0,
      description: description ?? null,
    });
    if (!course.thumbnailUrl) {
      const thumb = getYouTubeThumbnailUrl(videoUrl);
      if (thumb) course.thumbnailUrl = thumb;
    }
    await course.save();

    const lecture = course.lessons[course.lessons.length - 1];
    if (
      Array.isArray(course.phases) &&
      course.phases.length > 0 &&
      Array.isArray(course.phases[0]?.modules) &&
      course.phases[0].modules.length > 0
    ) {
      const targetMod = course.phases[0].modules[0];
      targetMod.lectures = Array.isArray(targetMod.lectures) ? targetMod.lectures : [];
      targetMod.lectures.push({
        id: String(lecture._id),
        title: lecture.title,
        type: 'video',
        videoUrl: lecture.videoUrl,
        durationSeconds: lecture.durationSeconds ?? 0,
      });
      course.markModified('phases');
      await course.save();
    }
    return ApiResponse.created(res, { lecture });
  } catch (error) {
    next(error);
  }
}

export async function deleteRecordedLecture(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user, {
      requireManage: true,
    });
    const { lessonId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      throw ApiError.badRequest('Invalid lecture ID');
    }

    const lesson = course.lessons.id(lessonId);
    if (!lesson) {
      throw ApiError.notFound('Lecture not found');
    }

    lesson.deleteOne();
    await course.save();

    return ApiResponse.success(res, { deletedId: lessonId });
  } catch (error) {
    next(error);
  }
}

export async function upsertCourseLivestream(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user, {
      requireManage: true,
    });

    const { title, youtubeUrl, meetUrl, status, scheduledAt } = req.body;
    const parsedYt = youtubeUrl ? parseYouTubeUrl(youtubeUrl) : null;

    course.livestream = {
      title,
      youtubeUrl: parsedYt ? parsedYt.watchUrl : null,
      embedUrl: parsedYt ? parsedYt.embedUrl : null,
      nocookieEmbedUrl: parsedYt ? parsedYt.nocookieEmbedUrl : null,
      meetUrl: meetUrl || null,
      status,
      scheduledAt: scheduledAt || null,
      updatedAt: new Date(),
    };
    await course.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`course:${course._id}`).emit('livestream:updated', {
        courseId: String(course._id),
        livestream: course.livestream,
      });
    }

    return ApiResponse.success(res, { livestream: course.livestream });
  } catch (error) {
    next(error);
  }
}

export async function getCourseLivestream(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user);
    return ApiResponse.success(res, { livestream: course.livestream || null });
  } catch (error) {
    next(error);
  }
}

export async function listLectureComments(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user);
    const { lessonId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(lessonId) || !course.lessons.id(lessonId)) {
      throw ApiError.notFound('Lecture not found');
    }

    const comments = await LectureComment.find({
      courseId: course._id,
      lessonId,
    })
      .sort({ createdAt: 1 })
      .limit(100);

    return ApiResponse.success(res, { comments });
  } catch (error) {
    next(error);
  }
}

export async function createLectureComment(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user);
    const { lessonId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(lessonId) || !course.lessons.id(lessonId)) {
      throw ApiError.notFound('Lecture not found');
    }

    const comment = await LectureComment.create({
      courseId: course._id,
      lessonId,
      authorId: req.user._id,
      authorName: formatAuthorName(req.user),
      authorRole: req.user.role,
      body: req.body.body,
    });

    return ApiResponse.created(res, { comment });
  } catch (error) {
    next(error);
  }
}

export async function listCourseChatMessages(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user);
    const messages = await LiveChatMessage.find({ courseId: course._id })
      .sort({ createdAt: -1 })
      .limit(50);

    return ApiResponse.success(res, { messages: messages.reverse() });
  } catch (error) {
    next(error);
  }
}

export async function postCourseChatMessage(req, res, next) {
  try {
    const course = await assertCourseAccess(req.params.courseId, req.user);
    const message = await LiveChatMessage.create({
      courseId: course._id,
      authorId: req.user._id,
      authorName: formatAuthorName(req.user),
      authorRole: req.user.role,
      body: req.body.body,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`course:${course._id}`).emit('chat:message', message.toJSON());
    }

    return ApiResponse.created(res, { message });
  } catch (error) {
    next(error);
  }
}
