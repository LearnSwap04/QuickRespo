import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Otp, IdentifierType, OtpPurpose } from '../models/Otp';
import { AppError } from '../middleware/error.middleware';
import { sendEmailOtp } from './email.service';
import { sendSmsOtp } from './sms.service';

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const MAX_WRONG_ATTEMPTS = 5;
const MAX_RESENDS = 3;

function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function createAndSendOtp(
  identifier: string,
  identifierType: IdentifierType,
  purpose: OtpPurpose
): Promise<{ expiresInSeconds: number }> {
  const existing = await Otp.findOne({ identifier, purpose });
  const now = new Date();

  if (existing?.lockedUntil && existing.lockedUntil > now) {
    const waitMinutes = Math.ceil(
      (existing.lockedUntil.getTime() - now.getTime()) / 60000
    );
    throw new AppError(
      `Too many failed attempts. Try again in ${waitMinutes} minute(s).`,
      429,
      'OTP_LOCKED'
    );
  }

  let resendCount = 0;
  if (existing) {
    if (existing.resendCount >= MAX_RESENDS) {
      throw new AppError(
        'Maximum OTP resend limit reached. Please wait 15 minutes.',
        429,
        'OTP_RESEND_LIMIT'
      );
    }
    resendCount = existing.resendCount + 1;
  }

  const otp = generateOtpCode();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  await Otp.findOneAndUpdate(
    { identifier, purpose },
    {
      identifier,
      identifierType,
      otpHash,
      purpose,
      attempts: 0,
      resendCount,
      lockedUntil: undefined,
      expiresAt,
    },
    { upsert: true, new: true }
  );

  if (identifierType === 'email') {
    await sendEmailOtp(identifier, otp);
  } else {
    await sendSmsOtp(identifier, otp);
  }

  return { expiresInSeconds: OTP_EXPIRY_MS / 1000 };
}

export async function verifyOtpCode(
  identifier: string,
  purpose: OtpPurpose,
  otp: string
): Promise<void> {
  const record = await Otp.findOne({ identifier, purpose });
  if (!record) {
    throw new AppError(
      'OTP not found or expired. Please request a new OTP.',
      400,
      'OTP_EXPIRED'
    );
  }

  const now = new Date();
  if (record.lockedUntil && record.lockedUntil > now) {
    const waitMinutes = Math.ceil(
      (record.lockedUntil.getTime() - now.getTime()) / 60000
    );
    throw new AppError(
      `Too many failed attempts. Try again in ${waitMinutes} minute(s).`,
      429,
      'OTP_LOCKED'
    );
  }

  if (record.expiresAt <= now) {
    await Otp.deleteOne({ _id: record._id });
    throw new AppError(
      'OTP has expired. Please request a new OTP.',
      400,
      'OTP_EXPIRED'
    );
  }

  const isMatch = await bcrypt.compare(otp, record.otpHash);
  if (!isMatch) {
    const nextAttempts = record.attempts + 1;
    if (nextAttempts >= MAX_WRONG_ATTEMPTS) {
      record.attempts = nextAttempts;
      record.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      await record.save();
      throw new AppError(
        'Maximum wrong OTP attempts reached. Locked for 15 minutes.',
        429,
        'OTP_LOCKED'
      );
    }

    record.attempts = nextAttempts;
    await record.save();
    throw new AppError(
      `Invalid OTP. ${MAX_WRONG_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
      400,
      'INVALID_OTP'
    );
  }

  await Otp.deleteOne({ _id: record._id });
}
