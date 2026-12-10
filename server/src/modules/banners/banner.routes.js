import { Router } from 'express';
import { getPublicBanners, serveBannerImage } from './banner.controller.js';

export const bannerRoutes = Router();

bannerRoutes.get('/', getPublicBanners);
bannerRoutes.get('/images/:key', serveBannerImage);
