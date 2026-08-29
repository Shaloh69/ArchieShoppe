import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.ACCESS_TOKEN_SECRET, { expiresIn: '15m' });
}

/**
 * The `jti` is load-bearing, not decoration.
 *
 * Without it the payload is {userId, email, role} plus a second-precision `iat`, so two
 * logins by the same user inside the same second produce a byte-identical JWT. The
 * refresh_tokens table has `token @unique`, so the second insert hits Prisma P2002 and the
 * user gets a 409 "A record with that value already exists" instead of a session.
 * Measured during the Phase 0 §0.2 audit: 5 of 6 concurrent logins for one account failed.
 *
 * A unique jti also makes each session independently revocable, which is what a unique
 * token column already assumes — previously two same-second sessions shared one row, so
 * logging out of one silently invalidated the other.
 */
export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign({ ...payload, jti: crypto.randomUUID() }, env.REFRESH_TOKEN_SECRET, {
    expiresIn: '7d',
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.ACCESS_TOKEN_SECRET) as JwtPayload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, env.REFRESH_TOKEN_SECRET) as JwtPayload;
}
