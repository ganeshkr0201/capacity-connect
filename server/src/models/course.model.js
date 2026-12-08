import mongoose from 'mongoose';
import { COURSE_STATUS, DIFFICULTY, LIVESTREAM_STATUS } from '@capacity-connect/shared';

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    videoFileName: {
      type: String,
      default: 'sample-lesson.mp4',
      trim: true,
    },
    videoUrl: {
      type: String,
      default: null,
      trim: true,
    },
    description: {
      type: String,
      default: null,
      trim: true,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: true }
);

const livestreamSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    youtubeUrl: {
      type: String,
      default: null,
      trim: true,
    },
    embedUrl: {
      type: String,
      default: null,
      trim: true,
    },
    nocookieEmbedUrl: {
      type: String,
      default: null,
      trim: true,
    },
    meetUrl: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(LIVESTREAM_STATUS),
      default: LIVESTREAM_STATUS.SCHEDULED,
    },
    scheduledAt: {
      type: String,
      default: null,
      trim: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: Object.values(DIFFICULTY),
      default: DIFFICULTY.BEGINNER,
    },
    duration: {
      type: Number,
      min: 1,
      max: 1000,
    },
    badgeLabel: { type: String, trim: true, default: null },
    language: { type: String, trim: true, default: 'English' },
    commencementDate: { type: String, trim: true, default: null },
    deliveryMode: { type: String, trim: true, default: 'Live + Recorded' },
    certificationLabel: { type: String, trim: true, default: 'Verified' },
    thumbnailUrl: { type: String, trim: true, default: null },
    enrolledCount: { type: Number, default: 0, min: 0 },
    aboutPoints: { type: [mongoose.Schema.Types.Mixed], default: [] },
    tools: { type: [String], default: [] },
    phases: { type: [mongoose.Schema.Types.Mixed], default: [] },
    testimonials: { type: [mongoose.Schema.Types.Mixed], default: [] },
    faqs: { type: [mongoose.Schema.Types.Mixed], default: [] },
    isSampleData: { type: Boolean, default: false },
    skills: {
      type: [String],
      default: [],
    },
    prerequisites: {
      type: String,
      default: null,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(COURSE_STATUS),
      default: COURSE_STATUS.DRAFT,
    },
    lessons: [lessonSchema],
    livestream: {
      type: livestreamSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

courseSchema.index({ trainerId: 1, status: 1, createdAt: -1 });
courseSchema.index({ status: 1, category: 1 });
courseSchema.index({ status: 1, createdAt: -1 });
courseSchema.index({ slug: 1 }, { unique: true, sparse: true });

export const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);
