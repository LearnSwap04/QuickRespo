import axios from 'axios';
import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

function buildOtpHtml(otp: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #0f766e; margin-bottom: 8px;">QuickRespo</h2>
      <p style="color: #475569; margin-top: 0;">Help is closer than you think.</p>
      <p>Use the verification code below to continue:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 16px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 8px; text-align: center; color: #0f766e;">
        ${otp}
      </div>
      <p style="color: #64748b; font-size: 13px; margin-top: 16px;">This code expires in 5 minutes.</p>
    </div>
  `;
}

function parseSender(fromHeader: string): { name: string; email: string } {
  const match = fromHeader.match(/^(.*)<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim().replace(/^"|"$/g, '') || 'QuickRespo', email: match[2].trim() };
  }
  return { name: 'QuickRespo', email: fromHeader.trim() };
}

export async function sendEmailOtp(email: string, otp: string): Promise<void> {
  const subject = 'Your QuickRespo Verification Code';
  const text = `Your QuickRespo OTP is ${otp}. It is valid for 5 minutes. Do not share this code with anyone.`;
  const html = buildOtpHtml(otp);

  if (env.brevoApiKey) {
    const sender = parseSender(env.emailFrom);
    await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender,
        to: [{ email }],
        subject,
        htmlContent: html,
        textContent: text,
      },
      {
        headers: {
          'api-key': env.brevoApiKey,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    return;
  }

  if (env.resendApiKey) {
    await axios.post(
      'https://api.resend.com/emails',
      {
        from: env.emailFrom,
        to: [email],
        subject,
        html,
        text,
      },
      {
        headers: {
          Authorization: `Bearer ${env.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    return;
  }

  if (!env.smtpUser || !env.smtpPass) {
    if (env.isDev) {
      console.log(`[DEV EMAIL OTP] To: ${email} | OTP: ${otp} (expires in 5 min)`);
      return;
    }
    throw new AppError(
      'Email OTP is not configured on the server yet. Set BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials.',
      503,
      'EMAIL_NOT_CONFIGURED'
    );
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  try {
    await transporter.sendMail({
      from: env.emailFrom,
      to: email,
      subject,
      text,
      html,
    });
  } catch (err) {
    console.error('[Email] SMTP delivery failed:', (err as Error).message);
    throw new AppError(
      'Email delivery timed out or was blocked by the server host. Use an HTTPS email API (BREVO_API_KEY or RESEND_API_KEY) or sign in with Mobile Number.',
      503,
      'EMAIL_DELIVERY_FAILED'
    );
  }
}
