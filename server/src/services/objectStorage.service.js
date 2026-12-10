import crypto from 'crypto';
import mongoose from 'mongoose';

const storedObjectSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    contentType: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const StoredObject =
  mongoose.models.StoredObject || mongoose.model('StoredObject', storedObjectSchema);

export async function putObject({ buffer, contentType, originalName, prefix = 'assignments' }) {
  const objectKey = `${prefix}/${crypto.randomUUID()}`;
  await StoredObject.create({
    key: objectKey,
    contentType,
    originalName,
    sizeBytes: buffer.length,
    data: buffer,
  });
  return { objectKey, sizeBytes: buffer.length };
}

export async function getObject(objectKey) {
  return StoredObject.findOne({ key: objectKey });
}

export async function deleteObject(objectKey) {
  if (!objectKey) return null;
  return StoredObject.deleteOne({ key: objectKey });
}
