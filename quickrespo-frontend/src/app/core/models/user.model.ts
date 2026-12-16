export type IdentifierType = 'email' | 'mobile';
export type OtpPurpose = 'register' | 'login';

export interface User {
  id: string;
  name: string;
  email: string | null;
  mobile: string | null;
  college: string | null;
  isVerified?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  code?: string;
}

export interface OtpRequestResponse {
  message: string;
  identifier: string;
  identifierType: IdentifierType;
  expiresInSeconds: number;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface PendingOtpContext {
  purpose: OtpPurpose;
  identifierType: IdentifierType;
  identifier: string;
  name?: string;
  college?: string;
}
