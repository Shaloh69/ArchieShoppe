import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../utils/jwt';
import { DEACTIVATED_CODE, DEACTIVATED_MESSAGE, isDeactivated } from '../services/accountStatusService';

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Missing or invalid Authorization header' });
    return;
  }
  const token = header.slice(7);
  let user: JwtPayload;
  try {
    user = verifyAccessToken(token);
  } catch {
    res.status(401).json({ message: 'Token expired or invalid' });
    return;
  }
  // Phase 5E E8.3: an access token issued before the account was deactivated stops working at once, not when it expires.
  try {
    if (await isDeactivated(user.userId)) {
      res.status(403).json({ message: DEACTIVATED_MESSAGE, code: DEACTIVATED_CODE });
      return;
    }
  } catch (e) {
    next(e);
    return;
  }
  req.user = user;
  next();
}
