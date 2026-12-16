import { Router } from 'express';
import { z } from 'zod';
import {
  firebasePhoneAuth,
  getMe,
  loginRequestOtp,
  loginVerifyOtp,
  logout,
  refreshAccessToken,
  registerRequestOtp,
  registerVerifyOtp,
} from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/error.middleware';
import { otpLimiter } from '../middleware/rateLimit.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

const emailSchema = z.string().trim().email('Enter a valid email address');
const mobileSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

const registerRequestSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    college: z.string().trim().max(150).optional(),
    email: emailSchema.optional(),
    mobile: mobileSchema.optional(),
  })
  .refine((data) => Boolean(data.email) !== Boolean(data.mobile), {
    message: 'Provide either an email or a mobile number',
  });

const loginRequestSchema = z
  .object({
    email: emailSchema.optional(),
    mobile: mobileSchema.optional(),
  })
  .refine((data) => Boolean(data.email) !== Boolean(data.mobile), {
    message: 'Provide either an email or a mobile number',
  });

const verifyOtpSchema = z
  .object({
    email: emailSchema.optional(),
    mobile: mobileSchema.optional(),
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  })
  .refine((data) => Boolean(data.email) !== Boolean(data.mobile), {
    message: 'Provide either an email or a mobile number',
  });

router.post(
  '/register/request-otp',
  otpLimiter,
  validateBody(registerRequestSchema),
  asyncHandler(registerRequestOtp)
);

router.post(
  '/register/verify-otp',
  validateBody(verifyOtpSchema),
  asyncHandler(registerVerifyOtp)
);

router.post(
  '/login/request-otp',
  otpLimiter,
  validateBody(loginRequestSchema),
  asyncHandler(loginRequestOtp)
);

router.post(
  '/login/verify-otp',
  validateBody(verifyOtpSchema),
  asyncHandler(loginVerifyOtp)
);

const firebasePhoneSchema = z.object({
  idToken: z.string().min(10, 'Firebase ID token is required'),
  purpose: z.enum(['register', 'login']),
  name: z.string().trim().min(2).max(100).optional(),
  college: z.string().trim().max(150).optional(),
});

router.post(
  '/firebase-phone',
  validateBody(firebasePhoneSchema),
  asyncHandler(firebasePhoneAuth)
);

router.post('/refresh', asyncHandler(refreshAccessToken));
router.post('/logout', asyncHandler(logout));
router.get('/me', requireAuth, asyncHandler(getMe));

export default router;
