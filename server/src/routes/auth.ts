import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import * as authService from '../services/authService';

const router = Router();

const REFRESH_COOKIE = 'refreshToken';
const REFRESH_COOKIE_PATH = '/api/auth/refresh';
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Refresh-token cookie options, derived from THIS request rather than from NODE_ENV.
 *
 * They used to be `secure: true, sameSite: 'none'` in production, which is what a cross-site setup
 * needs (the API on one domain, the apps on others). The apps now reach the API through their own
 * same-origin proxy (each client app's next.config.js rewrites), so the cookie is plain first-party and
 * 'lax' is both sufficient and stricter.
 *
 * `secure` follows the actual connection instead of a blanket production flag. Behind the public
 * tunnel the request is HTTPS and the cookie is Secure. The kiosk, though, reaches its app over
 * plain HTTP on the server's Tailscale IP (a stable address — the tunnel hostname is not), and a
 * browser silently DROPS a Secure cookie set over HTTP: every reload would log the kiosk user out
 * with no error anywhere. `req.secure` honours X-Forwarded-Proto via `trust proxy` (index.ts).
 */
function refreshCookieOptions(req: Request) {
  return {
    httpOnly: true,
    secure: req.secure,
    sameSite: 'lax' as const,
    path: REFRESH_COOKIE_PATH,
  };
}

router.post('/register', async (req: Request, res: Response) => {
  const parsed = authService.registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const user = await authService.register(parsed.data);
  res.status(201).json({ user });
});

router.post('/login', async (req: Request, res: Response) => {
  const parsed = authService.loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const result = await authService.login(parsed.data);
  res.cookie(REFRESH_COOKIE, result.refreshToken, {
    ...refreshCookieOptions(req),
    maxAge: REFRESH_MAX_AGE_MS,
  });
  res.json({ accessToken: result.accessToken, user: result.user });
});

router.post('/refresh', async (req: Request, res: Response) => {
  const token: string | undefined = req.cookies?.refreshToken;
  if (!token) {
    res.status(401).json({ message: 'No refresh token' });
    return;
  }
  try {
    const result = await authService.refresh(token);
    res.cookie(REFRESH_COOKIE, result.refreshToken, {
      ...refreshCookieOptions(req),
      maxAge: REFRESH_MAX_AGE_MS,
    });
    res.json({ accessToken: result.accessToken });
  } catch {
    // Token invalid, expired, or revoked — clear the stale cookie and ask client to re-login
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions(req));
    res.status(401).json({ message: 'Session expired' });
  }
});

router.post('/logout', async (req: Request, res: Response) => {
  const token: string | undefined = req.cookies?.refreshToken;
  if (token) await authService.logout(token);
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions(req));
  res.json({ message: 'Logged out' });
});

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await authService.getMe(req.user!.userId);
  res.json({ user });
});

export default router;
