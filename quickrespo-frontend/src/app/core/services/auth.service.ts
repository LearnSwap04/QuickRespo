import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, firstValueFrom, map, Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse,
  AuthResponse,
  OtpRequestResponse,
  User,
} from '../models/user.model';
import { StorageService } from './storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private readonly accessTokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<User | null>(null);
  private sessionInitPromise: Promise<void> | null = null;

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.accessTokenSignal() && this.userSignal()));

  getAccessToken(): string | null {
    return this.accessTokenSignal();
  }

  async ensureSessionInitialized(): Promise<void> {
    if (this.isAuthenticated()) return;
    if (!this.sessionInitPromise) {
      this.sessionInitPromise = firstValueFrom(
        this.refreshToken().pipe(
          map(() => void 0),
          catchError(() => of(void 0))
        )
      );
    }
    await this.sessionInitPromise;
  }

  requestRegisterOtp(payload: {
    name: string;
    college?: string;
    email?: string;
    mobile?: string;
  }): Observable<OtpRequestResponse> {
    return this.http
      .post<ApiResponse<OtpRequestResponse>>(`${this.apiUrl}/register/request-otp`, payload)
      .pipe(map((res) => res.data));
  }

  verifyRegisterOtp(payload: {
    email?: string;
    mobile?: string;
    otp: string;
  }): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register/verify-otp`, payload, {
        withCredentials: true,
      })
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data))
      );
  }

  requestLoginOtp(payload: {
    email?: string;
    mobile?: string;
  }): Observable<OtpRequestResponse> {
    return this.http
      .post<ApiResponse<OtpRequestResponse>>(`${this.apiUrl}/login/request-otp`, payload)
      .pipe(map((res) => res.data));
  }

  verifyLoginOtp(payload: {
    email?: string;
    mobile?: string;
    otp: string;
  }): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login/verify-otp`, payload, {
        withCredentials: true,
      })
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data))
      );
  }

  verifyFirebasePhone(payload: {
    idToken: string;
    purpose: 'register' | 'login';
    name?: string;
    college?: string;
  }): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(`${this.apiUrl}/firebase-phone`, payload, {
        withCredentials: true,
      })
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data))
      );
  }

  refreshToken(): Observable<AuthResponse> {
    return this.http
      .post<ApiResponse<AuthResponse>>(
        `${this.apiUrl}/refresh`,
        {},
        { withCredentials: true }
      )
      .pipe(
        map((res) => res.data),
        tap((data) => this.setSession(data))
      );
  }

  logout(): Observable<void> {
    return this.http
      .post<ApiResponse<{ message: string }>>(
        `${this.apiUrl}/logout`,
        {},
        { withCredentials: true }
      )
      .pipe(
        map(() => void 0),
        tap(() => this.clearSession()),
        catchError(() => {
          this.clearSession();
          return of(void 0);
        })
      );
  }

  updateProfile(payload: { name: string; college?: string }): Observable<User> {
    return this.http
      .patch<ApiResponse<{ user: User }>>(`${environment.apiUrl}/user/profile`, payload)
      .pipe(
        map((res) => res.data.user),
        tap((user) => this.userSignal.set(user))
      );
  }

  private setSession(data: AuthResponse): void {
    this.accessTokenSignal.set(data.accessToken);
    this.userSignal.set(data.user);
    this.storage.clearPendingOtpContext();
  }

  clearSession(): void {
    this.accessTokenSignal.set(null);
    this.userSignal.set(null);
    this.sessionInitPromise = null;
  }
}
