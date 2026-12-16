import { Request, Response } from 'express';
import { User, IUser } from '../models/User';
import { IdentifierType } from '../models/Otp';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { createAndSendOtp, verifyOtpCode } from '../services/otp.service';
import { verifyFirebasePhoneToken } from '../services/firebase.service';
import {
  clearRefreshCookie,
  REFRESH_COOKIE_NAME,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/token.service';

function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const tenDigits = digits.startsWith('91') && digits.length === 12
    ? digits.slice(2)
    : digits;
  return `+91${tenDigits}`;
}

function parseIdentifier(input: { email?: string; mobile?: string }): {
  identifier: string;
  identifierType: IdentifierType;
  filter: Record<string, string>;
} {
  if (input.email) {
    const email = input.email.trim().toLowerCase();
    return {
      identifier: email,
      identifierType: 'email',
      filter: { email },
    };
  }
  if (input.mobile) {
    const mobile = normalizeMobile(input.mobile);
    return {
      identifier: mobile,
      identifierType: 'mobile',
      filter: { mobile },
    };
  }
  throw new AppError('Email or mobile number is required', 400, 'VALIDATION_ERROR');
}

function serializeUser(user: IUser) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email ?? null,
    mobile: user.mobile ?? null,
    college: user.college ?? null,
    isVerified: user.isVerified,
  };
}

export async function registerRequestOtp(req: Request, res: Response): Promise<void> {
  const { name, college, email, mobile } = req.body as {
    name: string;
    college?: string;
    email?: string;
    mobile?: string;
  };
  const { identifier, identifierType, filter } = parseIdentifier({ email, mobile });

  const existing = await User.findOne(filter);
  if (existing && existing.isVerified) {
    throw new AppError(
      'An account with this identifier already exists. Please login.',
      409,
      'USER_EXISTS'
    );
  }

  if (existing) {
    existing.name = name.trim();
    if (college !== undefined) existing.college = college.trim() || undefined;
    await existing.save();
  } else {
    await User.create({
      name: name.trim(),
      college: college?.trim() || undefined,
      ...(identifierType === 'email' ? { email: identifier } : { mobile: identifier }),
      isVerified: false,
    });
  }

  const { expiresInSeconds } = await createAndSendOtp(
    identifier,
    identifierType,
    'register'
  );

  res.status(200).json({
    success: true,
    data: {
      message: 'OTP sent successfully',
      identifier,
      identifierType,
      expiresInSeconds,
    },
  });
}

export async function registerVerifyOtp(req: Request, res: Response): Promise<void> {
  const { email, mobile, otp } = req.body as {
    email?: string;
    mobile?: string;
    otp: string;
  };
  const { identifier, filter } = parseIdentifier({ email, mobile });

  const user = await User.findOne(filter);
  if (!user) {
    throw new AppError('Registration record not found', 404, 'USER_NOT_FOUND');
  }

  await verifyOtpCode(identifier, 'register', otp);

  user.isVerified = true;
  user.lastLoginAt = new Date();
  await user.save();

  const payload = { userId: String(user._id), name: user.name };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: serializeUser(user),
    },
  });
}

export async function loginRequestOtp(req: Request, res: Response): Promise<void> {
  const { email, mobile } = req.body as { email?: string; mobile?: string };
  const { identifier, identifierType, filter } = parseIdentifier({ email, mobile });

  const user = await User.findOne({ ...filter, isVerified: true });
  if (!user) {
    throw new AppError(
      'No verified account found for this identifier. Please register first.',
      404,
      'USER_NOT_FOUND'
    );
  }

  const { expiresInSeconds } = await createAndSendOtp(
    identifier,
    identifierType,
    'login'
  );

  res.status(200).json({
    success: true,
    data: {
      message: 'OTP sent successfully',
      identifier,
      identifierType,
      expiresInSeconds,
    },
  });
}

export async function loginVerifyOtp(req: Request, res: Response): Promise<void> {
  const { email, mobile, otp } = req.body as {
    email?: string;
    mobile?: string;
    otp: string;
  };
  const { identifier, filter } = parseIdentifier({ email, mobile });

  const user = await User.findOne({ ...filter, isVerified: true });
  if (!user) {
    throw new AppError('Account not found', 404, 'USER_NOT_FOUND');
  }

  await verifyOtpCode(identifier, 'login', otp);

  user.lastLoginAt = new Date();
  await user.save();

  const payload = { userId: String(user._id), name: user.name };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: serializeUser(user),
    },
  });
}

export async function refreshAccessToken(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (!token) {
    throw new AppError('Refresh token missing', 401, 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearRefreshCookie(res);
    throw new AppError('Invalid or expired refresh token', 401, 'TOKEN_EXPIRED');
  }

  const user = await User.findById(payload.userId);
  if (!user || !user.isVerified) {
    clearRefreshCookie(res);
    throw new AppError('User not found', 401, 'UNAUTHORIZED');
  }

  const accessToken = signAccessToken({
    userId: String(user._id),
    name: user.name,
  });

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: serializeUser(user),
    },
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearRefreshCookie(res);
  res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  const user = await User.findById(req.user?.userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { user: serializeUser(user) },
  });
}

export async function firebasePhoneAuth(req: Request, res: Response): Promise<void> {
  const { idToken, purpose, name, college } = req.body as {
    idToken: string;
    purpose: 'register' | 'login';
    name?: string;
    college?: string;
  };

  const { phoneNumber } = await verifyFirebasePhoneToken(idToken);
  const mobile = normalizeMobile(phoneNumber);

  let user = await User.findOne({ mobile });

  if (purpose === 'login') {
    if (!user || !user.isVerified) {
      throw new AppError(
        'No verified account found for this mobile number. Please register first.',
        404,
        'USER_NOT_FOUND'
      );
    }
    user.lastLoginAt = new Date();
    await user.save();
  } else {
    if (user && user.isVerified) {
      // Allow seamless sign-in if already verified, or update name if unverified
      user.lastLoginAt = new Date();
      await user.save();
    } else if (user) {
      user.name = name?.trim() || user.name;
      if (college !== undefined) user.college = college.trim() || undefined;
      user.isVerified = true;
      user.lastLoginAt = new Date();
      await user.save();
    } else {
      if (!name || name.trim().length < 2) {
        throw new AppError(
          'Name is required for registration',
          400,
          'VALIDATION_ERROR'
        );
      }
      user = await User.create({
        name: name.trim(),
        college: college?.trim() || undefined,
        mobile,
        isVerified: true,
        lastLoginAt: new Date(),
      });
    }
  }

  const payload = { userId: String(user._id), name: user.name };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: serializeUser(user),
    },
  });
}
