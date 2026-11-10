import crypto from 'crypto';
import multer from 'multer';
import { env } from '../config/env';
import { saveMedia } from '../utils/storage';

/**
 * Listing photos and an optional video (Phase 5E E11.3). Owner 2026-11-07: "They will shuffle through the images. Images should
 * be mandatory, at least 3. Video is only optional." Record: docs/decisions/listing-photos-video.md.
 *
 * POST /api/items takes the photos as repeated `images` fields (the old single `image` field still counts as the first photo) and
 * one optional `video`. Everything is checked BEFORE anything is stored or charged: a refused listing leaves no files and no debit.
 */

export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 8;
export const PHOTO_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
// What a phone records: mp4 (Android, most), mov (iPhone), webm (a browser recording).
export const VIDEO_TYPES: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const maxPhotoBytes = () => env.MAX_FILE_SIZE_MB * 1024 * 1024;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const PHOTO_ONLY = 'Listing photos must be jpg, png or webp';
const VIDEO_ONLY = 'A listing video must be mp4, webm or mov';

type File = { buffer: Buffer; mimetype: string; originalname: string; fieldname?: string };

/** multer for POST /api/items: memory storage; the per-file cap is the video's, photos are held to their own cap in checkListingFiles. */
export const listingUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES, files: MAX_PHOTOS + 2 },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'video') {
      if (VIDEO_TYPES[file.mimetype]) cb(null, true);
      else cb(err(400, VIDEO_ONLY));
    } else if (PHOTO_TYPES[file.mimetype]) cb(null, true);
    else cb(err(400, PHOTO_ONLY));
  },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'images', maxCount: MAX_PHOTOS },
  { name: 'video', maxCount: 1 },
]);

/** The photos in order (the legacy `image` first) and the video, validated. Throws 400 with a message the seller can act on. */
export function checkListingFiles(files: Record<string, File[]> | undefined): { photos: File[]; video: File | null } {
  const photos = [...(files?.image ?? []), ...(files?.images ?? [])];
  const video = files?.video?.[0] ?? null;
  if (photos.length < MIN_PHOTOS) {
    throw err(400, `Add at least ${MIN_PHOTOS} photos of the item (${photos.length} added)`);
  }
  if (photos.length > MAX_PHOTOS) throw err(400, `Up to ${MAX_PHOTOS} photos per listing`);
  for (const p of photos) {
    if (!PHOTO_TYPES[p.mimetype]) throw err(400, PHOTO_ONLY);
    if (p.buffer.length > maxPhotoBytes()) throw err(400, `A photo can be up to ${env.MAX_FILE_SIZE_MB} MB`);
  }
  if (video) {
    if (!VIDEO_TYPES[video.mimetype]) throw err(400, VIDEO_ONLY);
    if (video.buffer.length > MAX_VIDEO_BYTES) throw err(400, 'A video can be up to 50 MB');
  }
  return { photos, video };
}

export type ListingMedia = { imageUrls: string[]; videoUrl: string | null };

/** Store checked files; returns the URLs to keep on the item (relative /media/... with the local driver). */
export async function saveListingMedia({ photos, video }: { photos: File[]; video: File | null }): Promise<ListingMedia> {
  const name = () => crypto.randomBytes(12).toString('hex');
  const imageUrls: string[] = [];
  for (const p of photos) imageUrls.push(await saveMedia(`items/${name()}.${PHOTO_TYPES[p.mimetype]}`, p.buffer, p.mimetype));
  const videoUrl = video ? await saveMedia(`items/${name()}.${VIDEO_TYPES[video.mimetype]}`, video.buffer, video.mimetype) : null;
  return { imageUrls, videoUrl };
}

/** A listing's photos as an array, for any item row (older rows have only imageUrl, or nothing). */
export function photosOf(item: { imageUrl: string | null; imageUrls?: unknown }): string[] {
  if (Array.isArray(item.imageUrls)) return item.imageUrls.filter((u): u is string => typeof u === 'string' && u.length > 0);
  return item.imageUrl ? [item.imageUrl] : [];
}
