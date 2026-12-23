import mongoose from 'mongoose';

const monthHabitTargetSchema = new mongoose.Schema(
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
      index: true,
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
    targetCount: {
      type: Number,
      required: true,
      min: 0,
      max: 31,
      validate: {
        validator: Number.isInteger,
        message: 'targetCount must be an integer',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

monthHabitTargetSchema.index(
  { userId: 1, habitId: 1, year: 1, month: 1 },
  { unique: true }
);
monthHabitTargetSchema.index({ userId: 1, year: 1, month: 1 });

export const MonthHabitTarget =
  mongoose.models.MonthHabitTarget ||
  mongoose.model('MonthHabitTarget', monthHabitTargetSchema);
