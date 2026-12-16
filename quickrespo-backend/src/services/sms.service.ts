import axios from 'axios';
import { env } from '../config/env';

export async function sendSmsOtp(mobile: string, otp: string): Promise<void> {
  const provider = env.smsProvider.toLowerCase();

  if (provider === 'console' || env.isDev) {
    console.log(`[DEV SMS OTP] To: ${mobile} | OTP: ${otp} (expires in 5 min)`);
    if (provider === 'console') {
      return;
    }
  }

  if (provider === 'msg91' && env.msg91AuthKey && env.msg91TemplateId) {
    await axios.post(
      'https://control.msg91.com/api/v5/otp',
      {
        template_id: env.msg91TemplateId,
        mobile: mobile.replace(/^\+/, ''),
        otp,
      },
      {
        headers: {
          authkey: env.msg91AuthKey,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    return;
  }

  if (
    provider === 'twilio' &&
    env.twilioAccountSid &&
    env.twilioAuthToken &&
    env.twilioFromNumber
  ) {
    const auth = Buffer.from(
      `${env.twilioAccountSid}:${env.twilioAuthToken}`
    ).toString('base64');
    const params = new URLSearchParams({
      To: mobile,
      From: env.twilioFromNumber,
      Body: `Your QuickRespo verification code is ${otp}. Valid for 5 minutes.`,
    });

    await axios.post(
      `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Messages.json`,
      params.toString(),
      {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 10000,
      }
    );
    return;
  }

  if (!env.isDev) {
    throw new Error(`SMS provider "${env.smsProvider}" is not properly configured`);
  }
}
