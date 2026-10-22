import { Router, Request, Response } from 'express';

const router = Router();

/**
 * PayMongo never calls UniThrift (owner ruling 2026-10-22, docs/decisions/
 * paymongo-shared-gateway.md). The shared gateway on Render receives PayMongo's webhooks
 * and forwards them to EngiRent's API; UniThrift confirms top-ups by polling the gateway
 * (services/paymentPoller.ts). So this route refuses everything, before reading a byte.
 *
 * Kept as a route rather than deleted so an old registration, a stray retry, or a forgery
 * gets an explicit refusal instead of the generic 404, and so qa/tests/api-audit/
 * webhooks.spec.ts can keep pinning that no payload can credit a wallet here. Nothing here
 * verifies a signature any more, because there is no secret to verify with: that removes
 * the whole forged-webhook class fixed on 2026-09-19 rather than guarding it.
 */
router.post('/paymongo', (_req: Request, res: Response) => {
  res.status(503).json({
    message: 'PayMongo webhooks are not accepted here: top-ups are confirmed through the payment gateway.',
  });
});

export default router;
