import mongoose from 'mongoose';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      enum: [ROLES.TRAINEE, ROLES.TRAINER, ROLES.ADMIN],
    },
    status: {
      type: String,
      required: true,
      enum: Object.values(USER_STATUS),
    },
    authProviders: {
      type: [String],
      enum: ['local', 'google'],
      default: ['local'],
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    phone: { type: String, trim: true, default: null },
    bio: { type: String, trim: true, default: null },
    organization: { type: String, trim: true, default: null },
    designation: { type: String, trim: true, default: null },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.googleId;
        delete ret.__v;
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, status: 1, createdAt: -1 });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
