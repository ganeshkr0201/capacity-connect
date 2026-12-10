import mongoose from 'mongoose';
import { bannerMetadataSchema, updateBannerSchema } from '@capacity-connect/shared';
import { Banner } from '../../models/banner.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import {
  processAndStoreBannerImage,
  readBannerImageObject,
  removeBannerImageObject,
} from './banner.service.js';

export async function getPublicBanners(_req, res, next) {
  try {
    const banners = await Banner.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .select('title altText imageUrl linkUrl order isActive createdAt updatedAt');
    return ApiResponse.success(res, { banners });
  } catch (err) {
    return next(err);
  }
}

export async function serveBannerImage(req, res, next) {
  try {
    const key = String(req.params.key || '').trim();
    if (!key || key.includes('..') || key.includes('/')) {
      return next(ApiError.notFound('Banner image not found'));
    }

    const stored = await readBannerImageObject(key);
    if (!stored) {
      return next(ApiError.notFound('Banner image not found'));
    }
    res.setHeader('Content-Type', stored.contentType || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    return res.send(stored.data);
  } catch (err) {
    if (err.code === 'ENOENT' || err.statusCode === 404) {
      return next(ApiError.notFound('Banner image not found'));
    }
    return next(err);
  }
}

export async function listAdminBanners(_req, res, next) {
  try {
    const banners = await Banner.find({}).sort({ order: 1, createdAt: -1 });
    return ApiResponse.success(res, { banners });
  } catch (err) {
    return next(err);
  }
}

export async function createAdminBanner(req, res, next) {
  let stored = null;
  try {
    const parsedMeta = bannerMetadataSchema.parse(req.body || {});
    stored = await processAndStoreBannerImage(req.file);

    const banner = await Banner.create({
      title: parsedMeta.title,
      altText: parsedMeta.altText || parsedMeta.title || 'Homepage banner',
      imageUrl: stored.imageUrl,
      objectKey: stored.objectKey,
      linkUrl: parsedMeta.linkUrl,
      order: parsedMeta.order,
      isActive: parsedMeta.isActive,
      uploadedBy: req.user._id,
    });

    return ApiResponse.created(res, { banner });
  } catch (err) {
    if (stored?.objectKey) {
      await removeBannerImageObject(stored.objectKey).catch(() => {});
    }
    return next(err);
  }
}

export async function updateAdminBanner(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.notFound('Banner not found'));
    }

    const updates = updateBannerSchema.parse(req.body || {});
    const banner = await Banner.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!banner) {
      return next(ApiError.notFound('Banner not found'));
    }

    return ApiResponse.success(res, { banner });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAdminBanner(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.notFound('Banner not found'));
    }

    const banner = await Banner.findByIdAndDelete(id);
    if (!banner) {
      return next(ApiError.notFound('Banner not found'));
    }

    await removeBannerImageObject(banner.objectKey).catch(() => {});
    return ApiResponse.success(res, { deleted: true, id: banner.id });
  } catch (err) {
    return next(err);
  }
}
