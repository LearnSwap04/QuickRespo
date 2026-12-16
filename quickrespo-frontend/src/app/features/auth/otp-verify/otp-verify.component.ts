import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PendingOtpContext } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { StorageService } from '../../../core/services/storage.service';

@Component({
  selector: 'app-otp-verify',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="brand-header">
          <div class="brand-badge">
            <mat-icon>verified_user</mat-icon>
          </div>
          <h1>Verify OTP</h1>
          <p class="subtitle">
            Enter the 6-digit code sent to
            <strong>{{ context()?.identifier }}</strong>
          </p>
        </div>

        <div class="otp-grid" role="group" aria-label="6-digit OTP input">
          @for (digit of digits(); track $index) {
            <input
              #otpInput
              type="text"
              inputmode="numeric"
              maxlength="1"
              class="otp-box"
              [value]="digit"
              [attr.aria-label]="'OTP digit ' + ($index + 1) + ' of 6'"
              (input)="onInput($event, $index)"
              (keydown)="onKeyDown($event, $index)"
              (paste)="onPaste($event)"
            />
          }
        </div>

        @if (errorMessage()) {
          <div class="error-banner" role="alert">
            <mat-icon>error_outline</mat-icon>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <button
          mat-flat-button
          color="primary"
          class="submit-btn"
          [disabled]="loading() || otpCode().length !== 6"
          (click)="verify()"
        >
          @if (loading()) {
            <mat-spinner diameter="20"></mat-spinner>
            <span>Verifying...</span>
          } @else {
            <span>Verify &amp; Continue</span>
          }
        </button>

        <div class="resend-row">
          @if (resendSeconds() > 0) {
            <span class="timer-text">Resend OTP in {{ resendSeconds() }}s</span>
          } @else if (resendCount() >= 3) {
            <span class="timer-text">Maximum resend attempts reached</span>
          } @else {
            <button mat-button color="primary" (click)="resendOtp()" [disabled]="resending()">
              Resend OTP ({{ 3 - resendCount() }} left)
            </button>
          }
        </div>

        <p class="auth-footer">
          <a [routerLink]="context()?.purpose === 'register' ? '/register' : '/login'">
            Change {{ context()?.identifierType === 'email' ? 'email' : 'mobile number' }}
          </a>
        </p>
        <div id="recaptcha-container"></div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: linear-gradient(145deg, #f0fdfa 0%, #f8fafc 55%, #eff6ff 100%);
    }
    .auth-card {
      width: 100%;
      max-width: 440px;
      background: var(--qr-surface);
      border: 1px solid var(--qr-border);
      border-radius: 20px;
      padding: 32px 28px;
      box-shadow: var(--qr-shadow);
    }
    .brand-header {
      text-align: center;
      margin-bottom: 24px;
    }
    .brand-badge {
      width: 52px;
      height: 52px;
      margin: 0 auto 12px;
      border-radius: 14px;
      background: var(--qr-primary);
      color: #fff;
      display: grid;
      place-items: center;
    }
    h1 {
      margin: 0 0 8px;
      font-size: 1.5rem;
      font-weight: 800;
    }
    .subtitle {
      margin: 0;
      font-size: 0.92rem;
      color: var(--qr-text-muted);
      word-break: break-word;
    }
    .otp-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 10px;
      margin-bottom: 20px;
    }
    .otp-box {
      width: 100%;
      height: 54px;
      text-align: center;
      font-size: 1.4rem;
      font-weight: 700;
      border: 2px solid var(--qr-border);
      border-radius: 12px;
      background: var(--qr-bg);
      color: var(--qr-text);
      outline: none;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .otp-box:focus {
      border-color: var(--qr-primary);
      box-shadow: 0 0 0 3px rgba(15, 118, 110, 0.15);
    }
    .error-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--qr-emergency-soft);
      color: var(--qr-emergency);
      font-size: 0.88rem;
      margin-bottom: 14px;
    }
    .submit-btn {
      width: 100%;
      height: 48px;
      font-size: 1rem;
      font-weight: 600;
      border-radius: 12px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .resend-row {
      margin-top: 16px;
      text-align: center;
      min-height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .timer-text {
      font-size: 0.88rem;
      color: var(--qr-text-muted);
    }
    .auth-footer {
      margin: 12px 0 0;
      text-align: center;
      font-size: 0.9rem;
    }
    .auth-footer a {
      color: var(--qr-primary);
      font-weight: 600;
      text-decoration: none;
    }
  `],
})
export class OtpVerifyComponent implements OnInit, OnDestroy {
  @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef<HTMLInputElement>>;

  private readonly authService = inject(AuthService);
  private readonly firebaseAuth = inject(FirebaseAuthService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  readonly context = signal<PendingOtpContext | null>(null);
  readonly digits = signal<string[]>(['', '', '', '', '', '']);
  readonly loading = signal(false);
  readonly resending = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly resendSeconds = signal(60);
  readonly resendCount = signal(0);

  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const ctx = this.storage.getPendingOtpContext();
    if (!ctx) {
      this.router.navigate(['/login']);
      return;
    }
    this.context.set(ctx);
    this.startTimer();
  }

  ngOnDestroy(): void {
    if (this.timerId) clearInterval(this.timerId);
  }

  otpCode(): string {
    return this.digits().join('');
  }

  onInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/\D/g, '').slice(-1);
    input.value = clean;

    const next = [...this.digits()];
    next[index] = clean;
    this.digits.set(next);
    this.errorMessage.set(null);

    if (clean && index < 5) {
      this.otpInputs.get(index + 1)?.nativeElement.focus();
    }
    if (next.every((d) => d.length === 1)) {
      this.verify();
    }
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.digits()[index] && index > 0) {
      this.otpInputs.get(index - 1)?.nativeElement.focus();
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') || '';
    const cleanDigits = pasted.replace(/\D/g, '').slice(0, 6).split('');
    if (cleanDigits.length === 0) return;

    const next = ['', '', '', '', '', ''];
    cleanDigits.forEach((d, i) => {
      next[i] = d;
    });
    this.digits.set(next);

    const focusIdx = Math.min(cleanDigits.length, 5);
    this.otpInputs.get(focusIdx)?.nativeElement.focus();

    if (cleanDigits.length === 6) {
      this.verify();
    }
  }

  async verify(): Promise<void> {
    const ctx = this.context();
    const otp = this.otpCode();
    if (!ctx || otp.length !== 6 || this.loading()) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    if (ctx.identifierType === 'mobile') {
      try {
        const idToken = await this.firebaseAuth.verifyPhoneOtp(otp);
        this.authService
          .verifyFirebasePhone({
            idToken,
            purpose: ctx.purpose,
            name: ctx.name,
            college: ctx.college,
          })
          .subscribe({
            next: () => {
              this.loading.set(false);
              this.router.navigate(['/home']);
            },
            error: (err) => {
              this.loading.set(false);
              this.errorMessage.set(err.message || 'Verification failed');
            },
          });
      } catch (err: unknown) {
        this.loading.set(false);
        this.errorMessage.set(
          (err as Error)?.message || 'Invalid OTP code. Please try again.'
        );
      }
      return;
    }

    const payload = { email: ctx.identifier, otp };
    const req$ =
      ctx.purpose === 'register'
        ? this.authService.verifyRegisterOtp(payload)
        : this.authService.verifyLoginOtp(payload);

    req$.subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/home']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.message || 'Invalid OTP');
      },
    });
  }

  async resendOtp(): Promise<void> {
    const ctx = this.context();
    if (!ctx || this.resendCount() >= 3 || this.resending()) return;

    this.resending.set(true);
    this.errorMessage.set(null);

    if (ctx.identifierType === 'mobile') {
      try {
        await this.firebaseAuth.sendPhoneOtp(ctx.identifier, 'recaptcha-container');
        this.resending.set(false);
        this.resendCount.update((c) => c + 1);
        this.digits.set(['', '', '', '', '', '']);
        this.startTimer();
      } catch (err: unknown) {
        this.resending.set(false);
        this.errorMessage.set(
          (err as Error)?.message || 'Could not resend OTP via Firebase'
        );
      }
      return;
    }

    const req$ =
      ctx.purpose === 'register'
        ? this.authService.requestRegisterOtp({
            name: ctx.name || 'Student',
            college: ctx.college,
            email: ctx.identifier,
          })
        : this.authService.requestLoginOtp({ email: ctx.identifier });

    req$.subscribe({
      next: () => {
        this.resending.set(false);
        this.resendCount.update((c) => c + 1);
        this.digits.set(['', '', '', '', '', '']);
        this.startTimer();
      },
      error: (err) => {
        this.resending.set(false);
        this.errorMessage.set(err.message || 'Could not resend OTP');
      },
    });
  }

  private startTimer(): void {
    if (this.timerId) clearInterval(this.timerId);
    this.resendSeconds.set(60);
    this.timerId = setInterval(() => {
      const current = this.resendSeconds();
      if (current <= 1) {
        this.resendSeconds.set(0);
        if (this.timerId) clearInterval(this.timerId);
      } else {
        this.resendSeconds.set(current - 1);
      }
    }, 1000);
  }
}
