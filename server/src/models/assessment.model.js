import mongoose from 'mongoose';
import {
  ASSESSMENT_STATUS,
  COMPETENCY_LEVEL,
  QUESTION_SOURCE,
} from '@capacity-connect/shared';

const questionSchema = new mongoose.Schema(
  {
    prompt: { type: String, required: true, trim: true },
    options: { type: [String], required: true },
    correctOptionIndex: { type: Number, required: true, min: 0 },
    competencyTag: { type: String, trim: true, default: 'General' },
    level: {
      type: Number,
      default: COMPETENCY_LEVEL.FOUNDATIONAL,
      min: COMPETENCY_LEVEL.FOUNDATIONAL,
      max: COMPETENCY_LEVEL.EXPERT,
    },
    weight: { type: Number, default: 1, min: 1 },
    source: {
      type: String,
      enum: Object.values(QUESTION_SOURCE),
      default: QUESTION_SOURCE.MANUAL,
    },
  },
  { _id: true }
);

const assessmentSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: null,
      trim: true,
    },
    passingScore: {
      type: Number,
      default: 80,
      min: 80,
      max: 100,
    },
    status: {
      type: String,
      enum: Object.values(ASSESSMENT_STATUS),
      default: ASSESSMENT_STATUS.ACTIVE,
    },
    questions: {
      type: [questionSchema],
      required: true,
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

assessmentSchema.index({ courseId: 1, status: 1, createdAt: -1 });
assessmentSchema.index({ trainerId: 1 });

export const Assessment =
  mongoose.models.Assessment || mongoose.model('Assessment', assessmentSchema);
