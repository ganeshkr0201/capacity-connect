import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  getLandingStats,
  getPublicTrainerById,
  getPublicTrainers,
  requestCallback,
  submitContactInquiry,
} from './public.controller.js';

const callbackRequestSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(20),
  email: z.union([z.string().trim().email('Please enter a valid email'), z.literal('')]).optional(),
  notes: z.string().trim().max(500).optional(),
});

const contactInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(200),
  phone: z.string().trim().min(7, 'Please enter a valid phone number').max(30),
  topic: z.string().trim().min(2).max(120).optional(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().min(5, 'Please describe your question or request').max(2000),
});

export const publicRoutes = Router();

publicRoutes.get('/landing-stats', getLandingStats);
publicRoutes.get('/trainers', getPublicTrainers);
publicRoutes.get('/trainers/:trainerId', getPublicTrainerById);
publicRoutes.post('/callback', authenticate, validate(callbackRequestSchema), requestCallback);
publicRoutes.post('/contact', authenticate, validate(contactInquirySchema), submitContactInquiry);
