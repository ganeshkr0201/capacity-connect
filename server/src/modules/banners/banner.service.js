import sharp from 'sharp';
import { ApiError } from '../../utils/ApiError.js';
import { deleteObject, getObject, putObject } from '../../services/objectStorage.service.js';

export const MAX_BANNER_BYTES = 7 * 1024 * 1024;

function hasValidImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return isJpeg || isPng || isWebp;
}

const FORMAT_TO_MIME = {
  jpeg: { contentType: 'image/jpeg', ext: 'jpg' },
  png: { contentType: 'image/png', ext: 'png' },
  webp: { contentType: 'image/webp', ext: 'webp' },
};

export async function processAndStoreBannerImage(file) {
  if (!file || !file.buffer) {
    throw ApiError.badRequest('Please select a banner image (PNG, JPG, or WebP).');
  }
  if (file.size > MAX_BANNER_BYTES || file.buffer.length > MAX_BANNER_BYTES) {
    throw ApiError.badRequest('Banner image must be 7 MB or smaller.');
  }
  if (!hasValidImageMagicBytes(file.buffer)) {
    throw ApiError.badRequest('Unsupported or corrupted image file. Use PNG, JPG, or WebP.');
  }

  let metadata;
  try {
    metadata = await sharp(file.buffer).metadata();
  } catch {
    throw ApiError.badRequest('Unsupported or corrupted image file. Use PNG, JPG, or WebP.');
  }

  const formatInfo = FORMAT_TO_MIME[metadata.format];
  if (!formatInfo) {
    throw ApiError.badRequest('Only PNG, JPG, or WebP images are allowed.');
  }

  const { objectKey } = await putObject({
    buffer: file.buffer,
    contentType: formatInfo.contentType,
    originalName: `banner.${formatInfo.ext}`,
    prefix: 'banners',
  });

  const uuid = objectKey.replace(/^banners\//, '');
  return {
    objectKey,
    imageUrl: `/api/v1/banners/images/${uuid}`,
  };
}

export async function readBannerImageObject(key) {
  return getObject(`banners/${key}`);
}

export async function removeBannerImageObject(objectKey) {
  if (objectKey) {
    await deleteObject(objectKey);
  }
}
