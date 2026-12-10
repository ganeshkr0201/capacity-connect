import mongoose from 'mongoose';
import {
  EMPLOYMENT_TYPES,
  LANGUAGE_LEVELS,
  OFFICE_HOUR_DAYS,
  ROLES,
  USER_STATUS,
} from '@capacity-connect/shared';

const subdocTransform = {
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
};

const languageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    level: { type: String, required: true, enum: LANGUAGE_LEVELS },
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    organization: { type: String, required: true, trim: true, maxlength: 120 },
    employmentType: { type: String, required: true, enum: EMPLOYMENT_TYPES },
    location: { type: String, trim: true, maxlength: 120, default: null },
    startMonth: { type: Number, required: true, min: 1, max: 12 },
    startYear: { type: Number, required: true, min: 1950 },
    endMonth: { type: Number, min: 1, max: 12, default: null },
    endYear: { type: Number, min: 1950, default: null },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 1000, default: null },
    order: { type: Number, default: 0 },
  },
  { toJSON: subdocTransform }
);

const educationSchema = new mongoose.Schema(
  {
    degree: { type: String, required: true, trim: true, maxlength: 120 },
    institution: { type: String, required: true, trim: true, maxlength: 150 },
    fieldOfStudy: { type: String, trim: true, maxlength: 120, default: null },
    startYear: { type: Number, required: true, min: 1950 },
    endYear: { type: Number, min: 1950, default: null },
    order: { type: Number, default: 0 },
  },
  { toJSON: subdocTransform }
);

const officeHourSlotSchema = new mongoose.Schema(
  {
    day: { type: String, required: true, enum: OFFICE_HOUR_DAYS },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const officeHoursSchema = new mongoose.Schema(
  {
    timezone: { type: String, trim: true, maxlength: 60, default: 'IST' },
    note: { type: String, trim: true, maxlength: 300, default: null },
    slots: { type: [officeHourSlotSchema], default: [] },
  },
  { _id: false }
);

const socialLinksSchema = new mongoose.Schema(
  {
    linkedin: { type: String, trim: true, default: null },
    github: { type: String, trim: true, default: null },
    x: { type: String, trim: true, default: null },
    website: { type: String, trim: true, default: null },
  },
  { _id: false }
);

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
    headline: { type: String, trim: true, maxlength: 90, default: null },
    photoObjectKey: { type: String, trim: true, default: null },
    photoUrl: { type: String, trim: true, default: null },
    signatureObjectKey: { type: String, trim: true, default: null },
    signatureUrl: { type: String, trim: true, default: null },
    bio: { type: String, trim: true, maxlength: 2000, default: null },
    organization: { type: String, trim: true, default: null },
    designation: { type: String, trim: true, default: null },
    languages: { type: [languageSchema], default: [] },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    socialLinks: { type: socialLinksSchema, default: () => ({}) },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    officeHours: { type: officeHoursSchema, default: null },
    showEmail: { type: Boolean, default: false },
    shareProgress: { type: Boolean, default: true },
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
