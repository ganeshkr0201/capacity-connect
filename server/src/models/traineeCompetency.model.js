import mongoose from 'mongoose';
import { COMPETENCY_LEVEL } from '@capacity-connect/shared';

const traineeCompetencySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    competencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Competency',
      required: true,
    },
    currentLevel: {
      type: Number,
      required: true,
      min: COMPETENCY_LEVEL.FOUNDATIONAL,
      max: COMPETENCY_LEVEL.EXPERT,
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

traineeCompetencySchema.index({ userId: 1, competencyId: 1 }, { unique: true });

export const TraineeCompetency =
  mongoose.models.TraineeCompetency ||
  mongoose.model('TraineeCompetency', traineeCompetencySchema);
