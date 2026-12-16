import { Injectable } from '@angular/core';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  ConfirmationResult,
  RecaptchaVerifier,
  getAuth,
  signInWithPhoneNumber,
} from 'firebase/auth';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class FirebaseAuthService {
  private readonly app: FirebaseApp =
    getApps().length > 0 ? getApps()[0] : initializeApp(environment.firebase);
  private readonly auth: Auth = getAuth(this.app);

  constructor() {
    isSupported()
      .then((supported) => {
        if (supported) getAnalytics(this.app);
      })
      .catch(() => {});
  }

  private recaptchaVerifier: RecaptchaVerifier | null = null;
  private confirmationResult: ConfirmationResult | null = null;

  async sendPhoneOtp(
    phoneWithCountryCode: string,
    containerId = 'recaptcha-container'
  ): Promise<void> {
    this.clearRecaptcha();
    this.recaptchaVerifier = new RecaptchaVerifier(this.auth, containerId, {
      size: 'invisible',
    });

    try {
      this.confirmationResult = await signInWithPhoneNumber(
        this.auth,
        phoneWithCountryCode,
        this.recaptchaVerifier
      );
    } catch (err) {
      this.clearRecaptcha();
      throw err;
    }
  }

  async verifyPhoneOtp(otp: string): Promise<string> {
    if (!this.confirmationResult) {
      throw new Error('OTP session expired. Please request a new OTP.');
    }

    const credential = await this.confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken();
    this.confirmationResult = null;
    this.clearRecaptcha();
    return idToken;
  }

  hasPendingConfirmation(): boolean {
    return this.confirmationResult !== null;
  }

  private clearRecaptcha(): void {
    if (this.recaptchaVerifier) {
      try {
        this.recaptchaVerifier.clear();
      } catch {
        // Ignore if DOM element was already removed on route change
      }
      this.recaptchaVerifier = null;
    }
  }
}
