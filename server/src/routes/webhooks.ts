import { Router, Request, Response } from 'express';
import { env } from '../config/env';
import * as paymongoService from '../services/paymongoService';

const router = Router();

// Raw body required for signature verification — mounted before express.json()
router.post('/paymongo', async (req: Request, res: Response) => {
  // PAYMENT_MODE=MANUAL (the default since 2026-09-19): nothing is registered with PayMongo,
  // so refuse before reading anything. Checked ahead of the signature so a forged payload
  // never reaches the HMAC code at all. The service repeats this check (fail closed twice).
  if (env.PAYMENT_MODE !== 'PAYMONGO') {
    res.status(503).json({ message: 'PayMongo webhooks are disabled: payments are confirmed manually.' });
    return;
  }
  const signature = req.headers['paymongo-signature'] as string;
  if (!signature) {
    res.status(400).json({ message: 'Missing PayMongo signature header' });
    return;
  }
  const rawBody = req.body as Buffer;
  try {
    const result = await paymongoService.handleWebhook(rawBody, signature);
    res.json(result);
  } catch (err) {
    const error = err as Error & { status?: number };
    res.status(error.status ?? 400).json({ message: error.message });
  }
});

export default router;
