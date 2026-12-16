import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { IdentifierType } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';
import { FirebaseAuthService } from '../../../core/services/firebase-auth.service';
import { StorageService } from '../../../core/services/storage.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="brand-header">
          <div class="brand-badge">
            <mat-icon>emergency_share</mat-icon>
          </div>
          <h1>QuickRespo</h1>
          <p class="slogan">Help is closer than you think.</p>
        </div>

        <h2>Create your student account</h2>

        <mat-button-toggle-group
          class="mode-toggle"
          [value]="mode()"
          (change)="switchMode($event.value)"
          aria-label="Registration method"
        >
          <mat-button-toggle value="mobile">
            <mat-icon>smartphone</mat-icon>
            Mobile Number
          </mat-button-toggle>
          <mat-button-toggle value="email">
            <mat-icon>mail</mat-icon>
            Email
          </mat-button-toggle>
        </mat-button-toggle-group>

        <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
          <mat-form-field appearance="outline">
            <mat-label>Full Name</mat-label>
            <input matInput formControlName="name" placeholder="e.g. Aarav Sharma" autocomplete="name" />
            <mat-icon matPrefix>person</mat-icon>
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <mat-error>Enter your full name (min 2 characters)</mat-error>
            }
          </mat-form-field>

          @if (mode() === 'mobile') {
            <mat-form-field appearance="outline">
              <mat-label>Mobile Number</mat-label>
              <span matTextPrefix class="prefix">+91&nbsp;</span>
              <input
                matInput
                formControlName="mobile"
                placeholder="9876543210"
                inputmode="numeric"
                maxlength="10"
                autocomplete="tel-national"
              />
              @if (form.controls.mobile.touched && form.controls.mobile.invalid) {
                <mat-error>Enter a valid 10-digit Indian mobile number</mat-error>
              }
            </mat-form-field>
          } @else {
            <mat-form-field appearance="outline">
              <mat-label>Email Address</mat-label>
              <input
                matInput
                type="email"
                formControlName="email"
                placeholder="you@college.edu"
                autocomplete="email"
              />
              <mat-icon matPrefix>alternate_email</mat-icon>
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <mat-error>Enter a valid email address</mat-error>
              }
            </mat-form-field>
          }

          <mat-form-field appearance="outline">
            <mat-label>College / University (Optional)</mat-label>
            <input
              matInput
              formControlName="college"
              placeholder="e.g. COEP Technological University"
            />
            <mat-icon matPrefix>school</mat-icon>
          </mat-form-field>

          @if (errorMessage()) {
            <div class="error-banner" role="alert">
              <mat-icon>error_outline</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <button
            mat-flat-button
            color="primary"
            type="submit"
            class="submit-btn"
            [disabled]="loading()"
          >
            @if (loading()) {
              <mat-spinner diameter="20"></mat-spinner>
              <span>Sending OTP...</span>
            } @else {
              <span>Send OTP</span>
            }
          </button>
        </form>

        <p class="auth-footer">
          Already registered?
          <a routerLink="/login">Login with OTP</a>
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
      margin-bottom: 20px;
    }
    .brand-badge {
      width: 52px;
      height: 52px;
      margin: 0 auto 10px;
      border-radius: 14px;
      background: var(--qr-primary);
      color: #fff;
      display: grid;
      place-items: center;
    }
    h1 {
      margin: 0;
      font-size: 1.65rem;
      font-weight: 800;
      color: var(--qr-primary);
    }
    .slogan {
      margin: 4px 0 0;
      font-size: 0.9rem;
      color: var(--qr-text-muted);
    }
    h2 {
      margin: 0 0 16px;
      font-size: 1.1rem;
      font-weight: 600;
      text-align: center;
    }
    .mode-toggle {
      width: 100%;
      display: grid;
      grid-template-columns: 1fr 1fr;
      margin-bottom: 20px;
      border-radius: 10px;
    }
    .mode-toggle mat-button-toggle {
      font-weight: 500;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .prefix {
      font-weight: 600;
      color: var(--qr-text-muted);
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
      margin-bottom: 8px;
    }
    .submit-btn {
      height: 48px;
      font-size: 1rem;
      font-weight: 600;
      border-radius: 12px;
      margin-top: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .auth-footer {
      margin: 20px 0 0;
      text-align: center;
      font-size: 0.9rem;
      color: var(--qr-text-muted);
    }
    .auth-footer a {
      color: var(--qr-primary);
      font-weight: 600;
      text-decoration: none;
      margin-left: 4px;
    }
    .auth-footer a:hover {
      text-decoration: underline;
    }
  `],
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly firebaseAuth = inject(FirebaseAuthService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  readonly mode = signal<IdentifierType>('mobile');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    email: [''],
    college: ['', [Validators.maxLength(150)]],
  });

  switchMode(newMode: IdentifierType): void {
    this.mode.set(newMode);
    this.errorMessage.set(null);

    if (newMode === 'mobile') {
      this.form.controls.mobile.setValidators([
        Validators.required,
        Validators.pattern(/^[6-9]\d{9}$/),
      ]);
      this.form.controls.email.clearValidators();
    } else {
      this.form.controls.email.setValidators([Validators.required, Validators.email]);
      this.form.controls.mobile.clearValidators();
    }
    this.form.controls.mobile.updateValueAndValidity();
    this.form.controls.email.updateValueAndValidity();
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { name, college, mobile, email } = this.form.getRawValue();

    if (this.mode() === 'mobile') {
      const fullMobile = `+91${mobile!.trim()}`;
      try {
        await this.firebaseAuth.sendPhoneOtp(fullMobile, 'recaptcha-container');
        this.loading.set(false);
        this.storage.setPendingOtpContext({
          purpose: 'register',
          identifierType: 'mobile',
          identifier: fullMobile,
          name: name!.trim(),
          college: college?.trim() || undefined,
        });
        this.router.navigate(['/verify-otp']);
      } catch (err: unknown) {
        this.loading.set(false);
        this.errorMessage.set(
          (err as Error)?.message || 'Failed to send SMS OTP via Firebase'
        );
      }
      return;
    }

    this.authService
      .requestRegisterOtp({
        name: name!.trim(),
        college: college?.trim() || undefined,
        email: email!.trim(),
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);
          this.storage.setPendingOtpContext({
            purpose: 'register',
            identifierType: res.identifierType,
            identifier: res.identifier,
            name: name!.trim(),
            college: college?.trim() || undefined,
          });
          this.router.navigate(['/verify-otp']);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(err.message || 'Failed to send OTP');
        },
      });
  }
}
