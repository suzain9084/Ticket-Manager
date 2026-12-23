import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { userRoles, type UserRole } from '../models/user';
import { AppError } from './appError';
import type { AuthClaims } from './authService';

function isUserRole(role: unknown): role is UserRole {
  return userRoles.includes(role as UserRole);
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const match = req.header('authorization')?.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    next(new AppError(401, 'A bearer token is required'));
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    next(new Error('JWT_SECRET must be set before using authentication'));
    return;
  }

  try {
    const payload = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      !isUserRole(payload.role)
    ) {
      next(new AppError(401, 'Token is invalid'));
      return;
    }

    req.auth = { sub: payload.sub, role: payload.role } satisfies AuthClaims;
    next();
  } catch {
    next(new AppError(401, 'Token is invalid or expired'));
  }
}
