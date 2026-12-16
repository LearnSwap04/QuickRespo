import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../services/token.service';
import { AppError } from './error.middleware';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    name: string;
  };
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      userId: payload.userId,
      name: payload.name,
    };
    next();
  } catch {
    throw new AppError('Invalid or expired access token', 401, 'TOKEN_EXPIRED');
  }
}
