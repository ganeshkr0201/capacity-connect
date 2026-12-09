import mongoose from 'mongoose';
import { ROLES } from '@capacity-connect/shared';

const liveChatMessageSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorRole: {
      type: String,
      enum: Object.values(ROLES),
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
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

liveChatMessageSchema.index({ courseId: 1, createdAt: -1 });

export const LiveChatMessage =
  mongoose.models.LiveChatMessage || mongoose.model('LiveChatMessage', liveChatMessageSchema);
