import mongoose from 'mongoose';

const adminBootstrapSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'initial_admin_lock',
    },
    provisionedByEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    provisionedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

export const AdminBootstrap =
  mongoose.models.AdminBootstrap ||
  mongoose.model('AdminBootstrap', adminBootstrapSchema, 'admin_bootstraps');

