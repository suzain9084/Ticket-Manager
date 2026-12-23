import { model, Schema, type InferSchemaType } from 'mongoose';

export const userRoles = ['user', 'agent'] as const;
export type UserRole = (typeof userRoles)[number];

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 50
    },
    password_hash: { type: String, required: true, select: false },
    role: { type: String, enum: userRoles, required: true, default: 'user' }
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false }
);

export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
