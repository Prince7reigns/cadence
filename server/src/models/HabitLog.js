import mongoose from 'mongoose';
import { isValidCalendarDate } from '../utils/dateUtils.js';

const habitLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    habitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Habit',
      required: true,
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
    status: {
      type: String,
      enum: ['done', 'missed', 'frozen'],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

habitLogSchema.index(
  { userId: 1, habitId: 1, date: 1 },
  { unique: true }
);
habitLogSchema.index({ userId: 1, date: 1 });
habitLogSchema.index({ userId: 1, habitId: 1, year: 1, month: 1, status: 1 });
habitLogSchema.index({ userId: 1, year: 1, date: 1 });

export const HabitLog =
  mongoose.models.HabitLog || mongoose.model('HabitLog', habitLogSchema);
