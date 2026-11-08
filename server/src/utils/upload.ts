import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import { env } from '../config/env';
import { saveMedia } from './storage';

// Keep the upload in memory, then hand the buffer to saveMedia() (utils/storage.ts), which
// decides where it actually lives. Multer never touches the disk itself.
const storage = multer.memoryStorage();

function fileFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error('Only image files are allowed (jpg, png, webp)'), { status: 400 }));
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024 },
});

/**
 * Store an uploaded item photo and return the URL to keep on the item.
 * Call this after multer has put the file into req.file (memoryStorage).
 */
export async function saveItemImage(file: Express.Multer.File): Promise<string> {
  const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
  const name = `items/${crypto.randomBytes(12).toString('hex')}${ext}`;
  return saveMedia(name, file.buffer, file.mimetype);
}
