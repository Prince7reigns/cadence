import mongoose from 'mongoose';
import { isValidCalendarDate } from '../utils/dateUtils.js';

const urgeLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      validate: {
        validator: isValidCalendarDate,
        message: 'date must be a valid YYYY-MM-DD date',
      },
    },
    year: {
      type: Number,
      required: true,
      min: 2000,
      max: 2100,
      validate: {
        validator: Number.isInteger,
        message: 'year must be an integer',
      },
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
      validate: {
        validator: Number.isInteger,
        message: 'month must be an integer',
      },
    },
    category: {
      type: String,
      enum: [
        'social_media',
        'gaming',
        'procrastination',
        'junk_food',
        'shopping',
        'other',
      ],
      required: true,
    },
    intensity: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      default: 3,
      validate: {
        validator: Number.isInteger,
        message: 'intensity must be an integer',
      },
    },
    outcome: {
      type: String,
      enum: ['resisted', 'delayed', 'acted'],
      required: true,
    },
    trigger: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 280,
      default: '',
    },
    occurredAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

urgeLogSchema.index({ userId: 1, date: 1, occurredAt: -1 });
urgeLogSchema.index({ userId: 1, year: 1, month: 1 });

export const UrgeLog =
  mongoose.models.UrgeLog || mongoose.model('UrgeLog', urgeLogSchema);
