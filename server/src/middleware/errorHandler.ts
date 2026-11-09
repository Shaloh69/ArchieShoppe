import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import { log } from '../utils/logger';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Validation error',
      errors: err.flatten().fieldErrors,
    });
    return;
  }

  // An upload over its size or count limit is the sender's mistake, not a server error (was a 500 for every upload route).
  if (err instanceof MulterError) {
    res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({
      message: err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large' : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'Too many files, or a file in the wrong field' : err.message,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ message: 'A record with that value already exists' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Record not found' });
      return;
    }
  }

  if (err instanceof Error) {
    const status = (err as Error & { status?: number }).status;
    const httpStatus = status && status >= 400 && status < 600 ? status : 500;

    // Only log server errors — 4xx are expected operational failures
    if (httpStatus >= 500) {
      log.sys.error(err.message, err.stack);
    }

    // `code` (additive, 2026-11-10): a machine-readable reason a client may act on, e.g. ACCOUNT_DEACTIVATED.
    const code = (err as Error & { code?: unknown }).code;
    res.status(httpStatus).json({ message: err.message || 'Internal server error', ...(httpStatus < 500 && typeof code === 'string' ? { code } : {}) });
    return;
  }

  res.status(500).json({ message: 'Internal server error' });
}
