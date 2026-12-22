import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 120,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    timezone: {
      type: String,
      required: true,
      default: 'Asia/Kolkata',
    },
    theme: {
      type: String,
      required: true,
      enum: ['dark', 'light'],
      default: 'dark',
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

function hidePrivateFields(_document, value) {
  delete value.passwordHash;
  delete value.__v;
  if (value._id) {
    value.id = value._id.toString();
    delete value._id;
  }
  return value;
}

userSchema.set('toJSON', { transform: hidePrivateFields });
userSchema.set('toObject', { transform: hidePrivateFields });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
