import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env';
import { prisma } from '../config/db';

const pythonClient = axios.create({
  baseURL: env.PYTHON_SERVER_URL,
  headers: { 'X-API-Key': env.PYTHON_API_KEY },
  timeout: 30000,
});

export interface ClassificationResult {
  verified: boolean;
  confidence: number;
  verdict: 'VERIFIED' | 'MANUAL_REVIEW' | 'REJECTED';
  details: Record<string, unknown>;
}

export async function extractFeatures(imagePath: string): Promise<Record<string, unknown>> {
  const form = new FormData();
  form.append('file', fs.createReadStream(imagePath));

  const response = await pythonClient.post('/api/v1/extract-features', form, {
    headers: form.getHeaders(),
  });
  return response.data;
}

export async function verifyItem(
  referencePath: string,
  returnPath: string,
): Promise<ClassificationResult> {
  const form = new FormData();
  form.append('reference_image', fs.createReadStream(referencePath));
  form.append('return_image', fs.createReadStream(returnPath));

  const response = await pythonClient.post('/api/v1/verify', form, {
    headers: form.getHeaders(),
  });
  return response.data;
}

/**
 * `CameraCapture.imagePath` is read back by `verifyItem()` via `fs.createReadStream`, so it
 * has to be a real filesystem path, not a served URL — a different contract from
 * `saveMedia()` (used for item photos), which deliberately returns a relative `/media/...`
 * URL for the browser. multer keeps uploads in memory (`utils/upload.ts`), so the buffer
 * has to be written to disk somewhere before either capture route can pass a path to
 * `recordCapture()` or `verifyItem()` — this was missing entirely; both callers were
 * passing `req.file.path`, which memoryStorage never sets, and Prisma rejected the
 * resulting `undefined` (`skipHappyPath: true` in the API audit table is exactly why this
 * had never been exercised).
 */
export async function saveCaptureFile(buffer: Buffer, slotId: string): Promise<string> {
  const safeSlot = slotId.replace(/[^A-Za-z0-9_-]/g, '');
  const dir = path.resolve(env.MEDIA_DIR, 'captures');
  await fsp.mkdir(dir, { recursive: true });
  const target = path.join(dir, `cam-${safeSlot}-${crypto.randomBytes(8).toString('hex')}.jpg`);
  await fsp.writeFile(target, buffer);
  return target;
}

export async function recordCapture(
  slotId: string,
  captureType: 'PLACEMENT' | 'RETURN',
  imagePath: string,
  itemId?: string,
  classificationResult?: Record<string, unknown>,
) {
  return prisma.cameraCapture.create({
    data: {
      slotId,
      captureType,
      imagePath,
      itemId,
      classificationResult: (classificationResult as object) ?? undefined,
    },
  });
}

export async function getCaptures(slotId: string, limit = 20) {
  return prisma.cameraCapture.findMany({
    where: { slotId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { item: { select: { id: true, title: true } } },
  });
}

export async function checkPythonHealth(): Promise<boolean> {
  try {
    await pythonClient.get('/api/v1/health', { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}
