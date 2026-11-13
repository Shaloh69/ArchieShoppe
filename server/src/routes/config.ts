import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as configService from '../services/configService';
import { readFileSync } from 'node:fs';

const router = Router();

// Public — frontends read fee rate to display prices correctly
router.get('/', async (_req, res: Response) => {
  const config = await configService.getAllConfig();
  res.json({ config });
});

// Public. Where phones open the shop right now (the kiosk's "scan to open the shop" QR). The quick tunnel hands out a new hostname
// on every restart, so a URL baked into the kiosk build goes stale; the server already writes the current one to PUBLIC_URLS_FILE
// (infra/server/public-urls.ps1: a line "shop  https://...  [HTTP 200]"). SHOP_PUBLIC_URL overrides it. null when neither is
// available: the kiosk then keeps its built-in address.
router.get('/shop-url', (_req, res: Response) => {
  let url: string | null = process.env.SHOP_PUBLIC_URL?.trim() || null;
  if (!url) {
    try {
      const file = process.env.PUBLIC_URLS_FILE || 'E:/UniThrift/run/public-urls.txt';
      const line = readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .find((l) => /^shop\s/i.test(l));
      url = line?.match(/https:\/\/[a-z0-9.-]+/i)?.[0] ?? null;
    } catch {
      url = null;
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({ url });
});

// Public — convenience endpoint for fee percentage only
router.get('/platform-fee', async (_req, res: Response) => {
  const feePct = await configService.getPlatformFeePct();
  res.json({ feePct });
});

// Admin — update platform fee percentage (0–50)
router.patch('/platform-fee', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const raw = req.body.fee_rate ?? req.body.feePct;
  const parsed = parseFloat(raw);
  if (isNaN(parsed) || parsed < 0 || parsed > 50) {
    res.status(400).json({ message: 'fee_rate must be a number between 0 and 50' });
    return;
  }
  await configService.setPlatformFeePct(parsed);
  res.json({ feePct: parsed, fee_rate: parsed, message: `Platform fee updated to ${parsed}%` });
});

export default router;
