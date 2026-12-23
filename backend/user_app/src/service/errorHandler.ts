import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { AppError } from './appError';

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: 'Request contains invalid data' });
    return;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  ) {
    res.status(409).json({ error: 'Username is already in use' });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'Request body must be valid JSON' });
    return;
  }

  console.error('Unhandled request error:', error);
  res.status(500).json({ error: 'Internal server error' });
};
