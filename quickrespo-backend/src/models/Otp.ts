import mongoose, { Document, Schema } from 'mongoose';

export type IdentifierType = 'email' | 'mobile';
export type OtpPurpose = 'register' | 'login';

export interface IOtp extends Document {
  identifier: string;
  identifierType: IdentifierType;
  otpHash: string;
  purpose: OtpPurpose;
  attempts: number;
  resendCount: number;
  lockedUntil?: Date;
  expiresAt: Date;
  createdAt: Date;
}

const otpSchema = new Schema<IOtp>(
  {
    identifier: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    identifierType: {
      type: String,
      enum: ['email', 'mobile'],
      required: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      enum: ['register', 'login'],
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    resendCount: {
      type: Number,
      default: 0,
    },
    lockedUntil: {
      type: Date,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

otpSchema.index({ identifier: 1, purpose: 1 });

export const Otp = mongoose.model<IOtp>('Otp', otpSchema);
