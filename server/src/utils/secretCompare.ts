import crypto from 'crypto';

/**
 * Constant-time string comparison. Length is compared first, which leaks only length.
 *
 * A plain `!==` leaks, through how long the reject takes, how many leading characters of a
 * guessed secret are right — enough to recover it one character at a time. Same class of bug
 * as the PayMongo webhook comparison fixed in Phase 0 §0.2. Every shared-secret check
 * (/ws/camera, /ws/esp) goes through this one function so none of them can regress alone.
 */
export function secretsMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Pulls the token out of an `Authorization: Bearer <token>` header value, if there is one. */
export function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const m = /^Bearer\s+(.+)$/i.exec(header.trim());
  return m ? m[1] : null;
}
