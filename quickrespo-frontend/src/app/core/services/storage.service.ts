import { Injectable } from '@angular/core';
import { PendingOtpContext } from '../models/user.model';

const OTP_CONTEXT_KEY = 'quickrespo_pending_otp';
const THEME_KEY = 'quickrespo_theme';

@Injectable({ providedIn: 'root' })
export class StorageService {
  setPendingOtpContext(ctx: PendingOtpContext): void {
    sessionStorage.setItem(OTP_CONTEXT_KEY, JSON.stringify(ctx));
  }

  getPendingOtpContext(): PendingOtpContext | null {
    const raw = sessionStorage.getItem(OTP_CONTEXT_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PendingOtpContext;
    } catch {
      return null;
    }
  }

  clearPendingOtpContext(): void {
    sessionStorage.removeItem(OTP_CONTEXT_KEY);
  }

  setDarkMode(enabled: boolean): void {
    localStorage.setItem(THEME_KEY, enabled ? 'dark' : 'light');
  }

  isDarkMode(): boolean {
    return localStorage.getItem(THEME_KEY) === 'dark';
  }
}
