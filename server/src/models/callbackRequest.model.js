import mongoose from 'mongoose';

const callbackRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, trim: true, lowercase: true, default: null },
    notes: { type: String, trim: true, maxlength: 500, default: null },
    supportEmail: { type: String, default: 'support@capacityconnect.in' },
    supportPhone: { type: String, default: '6205106008' },
  },
  { timestamps: true }
);

export const PublicCallbackRequest =
  mongoose.models.PublicCallbackRequest ||
  mongoose.model('PublicCallbackRequest', callbackRequestSchema);
