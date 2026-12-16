import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

export async function sendEmailOtp(email: string, otp: string): Promise<void> {
  if (!env.smtpUser || !env.smtpPass) {
    if (env.isDev) {
      console.log(`[DEV EMAIL OTP] To: ${email} | OTP: ${otp} (expires in 5 min)`);
      return;
    }
    throw new AppError(
      'Email OTP is not configured on the server yet. Please configure SMTP credentials or use Mobile Number.',
      503,
      'EMAIL_NOT_CONFIGURED'
    );
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  await transporter.sendMail({
    from: env.emailFrom,
    to: email,
    subject: 'Your QuickRespo Verification Code',
    text: `Your QuickRespo OTP is ${otp}. It is valid for 5 minutes. Do not share this code with anyone.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #0f766e; margin-bottom: 8px;">QuickRespo</h2>
        <p style="color: #475569; margin-top: 0;">Help is closer than you think.</p>
        <p>Use the verification code below to continue:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 16px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; text-align: center; color: #0f766e;">
          ${otp}
        </div>
        <p style="color: #64748b; font-size: 13px; margin-top: 16px;">This code expires in 5 minutes.</p>
      </div>
    `,
  });
}
