import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { getTechNews } from '../../services/techNews.service.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export const newsRoutes = Router();

newsRoutes.use(authenticate);

newsRoutes.get('/tech', async (req, res, next) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    const result = await getTechNews({ forceRefresh });
    return ApiResponse.success(res, result);
  } catch (error) {
    next(error);
  }
});
