import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { streamLessonVideo } from './stream.controller.js';

export const streamRoutes = Router();

streamRoutes.get('/:courseId/:lessonId', authenticate, streamLessonVideo);
