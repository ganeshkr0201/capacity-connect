import mongoose from 'mongoose';

const toJsonTransform = {
  transform(_doc, ret) {
    delete ret.__v;
    ret.id = ret._id;
    delete ret._id;
    return ret;
  },
};

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
  },
  { timestamps: true, toJSON: toJsonTransform }
);

const ticketReplySchema = new mongoose.Schema(
  {
    senderRole: {
      type: String,
      enum: ['admin', 'support', 'trainee', 'trainer'],
      default: 'support',
    },
    senderName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Capacity Connect Support',
    },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true, toJSON: toJsonTransform }
);

const supportTicketSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requesterName: { type: String, trim: true, maxlength: 120, default: '' },
    requesterEmail: { type: String, trim: true, maxlength: 200, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    topic: { type: String, trim: true, maxlength: 120, default: '' },
    source: {
      type: String,
      enum: ['support', 'contact', 'callback'],
      default: 'support',
    },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ['Open', 'In progress', 'Resolved'],
      default: 'Open',
    },
    replies: { type: [ticketReplySchema], default: [] },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
supportTicketSchema.index({ userId: 1, createdAt: -1 });

const callbackRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['pending', 'contacted'], default: 'pending' },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
callbackRequestSchema.index({ userId: 1, createdAt: -1 });

const portalEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    dateLabel: { type: String, required: true, trim: true },
    timeLabel: { type: String, required: true, trim: true },
    type: { type: String, enum: ['masterclass', 'cohort'], default: 'masterclass' },
    registeredUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isSampleData: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJsonTransform }
);

const dailyActivitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dateKey: { type: String, required: true, trim: true },
    minutesWatched: { type: Number, default: 0, min: 0 },
    questionsAttempted: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
dailyActivitySchema.index({ userId: 1, dateKey: 1 }, { unique: true });

const newsItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, toJSON: toJsonTransform }
);

const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, trim: true, default: '' },
    outcome: { type: String, trim: true, default: '' },
    quote: { type: String, required: true, trim: true },
    isSampleData: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJsonTransform }
);

const lectureProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: String, required: true, trim: true },
    positionSeconds: { type: Number, default: 0, min: 0 },
    watchedSeconds: { type: Number, default: 0, min: 0 },
    durationSeconds: { type: Number, default: 0, min: 0 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
lectureProgressSchema.index({ userId: 1, courseId: 1, lessonId: 1 }, { unique: true });

const lessonNoteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: String, required: true, trim: true },
    content: { type: String, default: '', maxlength: 10000 },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
lessonNoteSchema.index({ userId: 1, courseId: 1, lessonId: 1 }, { unique: true });

const lessonRatingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, default: '', maxlength: 1000 },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
lessonRatingSchema.index({ userId: 1, courseId: 1, lessonId: 1 }, { unique: true });

const assignmentSubmissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    lessonId: { type: String, required: true, trim: true },
    objectKey: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    attemptNumber: { type: Number, required: true, min: 1 },
    maxPoints: { type: Number, default: 100, min: 1 },
    marks: { type: Number, default: null, min: 0 },
    feedback: { type: String, trim: true, default: '', maxlength: 2000 },
    status: {
      type: String,
      enum: ['awaiting_review', 'reviewed'],
      default: 'awaiting_review',
    },
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    gradedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: toJsonTransform }
);
assignmentSubmissionSchema.index({ userId: 1, courseId: 1, lessonId: 1, createdAt: -1 });
assignmentSubmissionSchema.index({ courseId: 1, status: 1, createdAt: -1 });

export const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);
export const SupportTicket =
  mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema);
export const CallbackRequest =
  mongoose.models.CallbackRequest || mongoose.model('CallbackRequest', callbackRequestSchema);
export const PortalEvent =
  mongoose.models.PortalEvent || mongoose.model('PortalEvent', portalEventSchema);
export const DailyActivity =
  mongoose.models.DailyActivity || mongoose.model('DailyActivity', dailyActivitySchema);
export const NewsItem = mongoose.models.NewsItem || mongoose.model('NewsItem', newsItemSchema);
export const Testimonial =
  mongoose.models.Testimonial || mongoose.model('Testimonial', testimonialSchema);
export const LectureProgress =
  mongoose.models.LectureProgress || mongoose.model('LectureProgress', lectureProgressSchema);
export const LessonNote =
  mongoose.models.LessonNote || mongoose.model('LessonNote', lessonNoteSchema);
export const LessonRating =
  mongoose.models.LessonRating || mongoose.model('LessonRating', lessonRatingSchema);
export const AssignmentSubmission =
  mongoose.models.AssignmentSubmission ||
  mongoose.model('AssignmentSubmission', assignmentSubmissionSchema);
