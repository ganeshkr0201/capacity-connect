import mongoose from 'mongoose';
import { COMPETENCY_LEVEL } from '@capacity-connect/shared';

const competencySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: null,
      trim: true,
    },
    targetLevel: {
      type: Number,
      required: true,
      default: COMPETENCY_LEVEL.ADVANCED,
      min: COMPETENCY_LEVEL.FOUNDATIONAL,
      max: COMPETENCY_LEVEL.EXPERT,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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

competencySchema.index({ category: 1, targetLevel: 1 });

export const Competency =
  mongoose.models.Competency || mongoose.model('Competency', competencySchema);
