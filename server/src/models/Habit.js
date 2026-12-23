import mongoose from 'mongoose';
import { isValidCalendarDate } from '../utils/dateUtils.js';

const habitSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 280,
      default: '',
    },
    category: {
      type: String,
      enum: ['health', 'focus', 'learning', 'build', 'mind', 'general'],
      default: 'general',
      required: true,
    },
    frequencyType: {
      type: String,
      enum: ['daily', 'weekdays', 'weekly_target'],
      default: 'daily',
      required: true,
    },
    scheduledDays: {
      type: [Number],
      default: [],
      validate: [
        {
          validator(days) {
            return days.every(
              (day) => Number.isInteger(day) && day >= 0 && day <= 6
            );
          },
          message: 'scheduledDays must contain integers from 0 to 6',
        },
        {
          validator(days) {
            return new Set(days).size === days.length;
          },
          message: 'scheduledDays must not contain duplicates',
        },
        {
          validator(days) {
            return this.frequencyType !== 'weekdays' || days.length > 0;
          },
          message: 'scheduledDays is required for weekdays',
        },
        {
          validator(days) {
            return this.frequencyType === 'weekdays' || days.length === 0;
          },
          message: 'scheduledDays must be empty unless frequencyType is weekdays',
        },
      ],
    },
    weeklyTarget: {
      type: Number,
      min: 1,
      max: 7,
      default: null,
      validate: {
        validator(value) {
          if (this.frequencyType === 'weekly_target') {
            return Number.isInteger(value) && value >= 1 && value <= 7;
          }
          return value === null;
        },
        message: 'weeklyTarget must be set only for weekly_target habits',
      },
    },
    isUncomfortable: {
      type: Boolean,
      default: false,
      required: true,
    },
    monthlyFreezeLimit: {
      type: Number,
      min: 0,
      max: 5,
      default: 2,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: 'monthlyFreezeLimit must be an integer',
      },
    },
    startDate: {
      type: String,
      required: true,
      validate: {
        validator: isValidCalendarDate,
        message: 'startDate must be a valid YYYY-MM-DD date',
      },
    },
    order: {
      type: Number,
      min: 0,
      default: 0,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: 'order must be an integer',
      },
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    archivedDate: {
      type: String,
      default: null,
      validate: {
        validator(value) {
          return value === null || isValidCalendarDate(value);
        },
        message: 'archivedDate must be a valid YYYY-MM-DD date',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

habitSchema.index({ userId: 1, archivedAt: 1, order: 1 });
habitSchema.index({ userId: 1, startDate: 1 });

export const Habit = mongoose.models.Habit || mongoose.model('Habit', habitSchema);
