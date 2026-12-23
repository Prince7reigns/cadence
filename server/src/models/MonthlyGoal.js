import mongoose from 'mongoose';

const monthlyGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    targetValue: {
      type: Number,
      min: 0,
      default: null,
    },
    currentValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    unit: {
      type: String,
      trim: true,
      maxlength: 24,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'done', 'dropped'],
      required: true,
      default: 'active',
    },
    order: {
      type: Number,
      min: 0,
      required: true,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'order must be an integer',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

monthlyGoalSchema.index({ userId: 1, year: 1, month: 1, order: 1 });
monthlyGoalSchema.index(
  { userId: 1, year: 1, month: 1, title: 1 },
  {
    unique: true,
    collation: { locale: 'en', strength: 2 },
  }
);

export const MonthlyGoal =
  mongoose.models.MonthlyGoal ||
  mongoose.model('MonthlyGoal', monthlyGoalSchema);
