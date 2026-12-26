import mongoose from 'mongoose';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const reviewHistoryEntrySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      match: DATE_REGEX,
    },
    fromStage: {
      type: String,
      enum: ['1d', '3d', '7d', '14d', 'mastered'],
      required: true,
    },
    toStage: {
      type: String,
      enum: ['1d', '3d', '7d', '14d', 'mastered'],
      required: true,
    },
    passed: {
      type: Boolean,
      required: true,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    reviewedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const revisionTopicSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },
    answer: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    subject: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'general',
    },
    effortWeight: {
      type: Number,
      enum: [1, 2, 3],
      required: true,
      default: 2,
      validate: {
        validator: Number.isInteger,
        message: 'effortWeight must be 1, 2, or 3',
      },
    },
    stage: {
      type: String,
      enum: ['1d', '3d', '7d', '14d', 'mastered'],
      required: true,
      default: '1d',
    },
    createdDate: {
      type: String,
      required: true,
      match: DATE_REGEX,
    },
    lastReviewedDate: {
      type: String,
      default: null,
      validate: {
        validator: (value) => value === null || DATE_REGEX.test(value),
        message: 'lastReviewedDate must be YYYY-MM-DD or null',
      },
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
    lastReviewNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    nextReviewDate: {
      type: String,
      default: null,
      validate: {
        validator: (value) => value === null || DATE_REGEX.test(value),
        message: 'nextReviewDate must be YYYY-MM-DD or null',
      },
    },
    reviewCount: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'reviewCount must be an integer',
      },
    },
    reviewHistory: {
      type: [reviewHistoryEntrySchema],
      default: [],
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

revisionTopicSchema.index({ userId: 1, archivedAt: 1, stage: 1, nextReviewDate: 1 });
revisionTopicSchema.index(
  { userId: 1, subject: 1, title: 1 },
  {
    unique: true,
    partialFilterExpression: { archivedAt: null },
  }
);

export const RevisionTopic =
  mongoose.models.RevisionTopic ||
  mongoose.model('RevisionTopic', revisionTopicSchema);
