import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    assessmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assessment',
      default: null,
    },
    certificateCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    traineeName: {
      type: String,
      required: true,
      trim: true,
    },
    courseTitle: {
      type: String,
      required: true,
      trim: true,
    },
    trainerName: {
      type: String,
      required: true,
      trim: true,
    },
    trainerSignature: {
      type: String,
      required: true,
      trim: true,
    },
    trainerSignatureUrl: {
      type: String,
      trim: true,
      default: null,
    },
    traineeSignature: {
      type: String,
      trim: true,
      default: null,
    },
    scorePercentage: {
      type: Number,
      required: true,
      min: 80,
      max: 100,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  }
);

certificateSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const Certificate =
  mongoose.models.Certificate || mongoose.model('Certificate', certificateSchema);
