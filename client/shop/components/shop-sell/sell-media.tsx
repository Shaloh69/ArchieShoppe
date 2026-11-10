"use client";

// Reference: design/references/pages/shop-sell/ and the gated template: form-layout (the dashed file box of top-up proof and refund
// evidence, rule 2a), imagery (the 1:1 thumb frame), button. Phase 5E E11.3 (owner 2026-11-07: "Images should be mandatory, at
// least 3. Video is only optional"): the sell form's photos (3 to 8, the first is the cover) and one optional video.

import { useEffect, useMemo, useRef } from "react";

import { Icon } from "@/components/icon/icon";

export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 8;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MAX_PHOTO_MB = 10; // server MAX_FILE_SIZE_MB
const MAX_VIDEO_MB = 50;

/** Files the picker refuses, with the reason the seller reads. */
export function refusedPhotos(files: File[]): string | null {
  for (const f of files) {
    if (!PHOTO_TYPES.includes(f.type)) return `${f.name}: photos must be JPG, PNG or WebP.`;
    if (f.size > MAX_PHOTO_MB * 1024 * 1024) return `${f.name} is over ${MAX_PHOTO_MB} MB.`;
  }
  return null;
}

export function refusedVideo(f: File): string | null {
  if (!VIDEO_TYPES.includes(f.type)) return `${f.name}: the video must be MP4, WebM or MOV.`;
  if (f.size > MAX_VIDEO_MB * 1024 * 1024) return `${f.name} is over ${MAX_VIDEO_MB} MB.`;
  return null;
}

function useObjectUrls(files: File[]) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

export interface SellPhotosProps {
  photos: File[];
  onChange: (photos: File[]) => void;
  error?: string;
  onRefuse: (message: string) => void;
}

/** The photo picker: chosen photos as tiles (the first marked Cover), Make cover / Remove on each, and an Add tile while under 8. */
export function SellPhotos({ photos, onChange, error, onRefuse }: SellPhotosProps) {
  const urls = useObjectUrls(photos);
  const input = useRef<HTMLInputElement>(null);
  const left = MAX_PHOTOS - photos.length;

  const add = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    const refused = refusedPhotos(files);
    if (refused) return onRefuse(refused);
    if (files.length > left) onRefuse(`Up to ${MAX_PHOTOS} photos: the first ${left} were added.`);
    onChange([...photos, ...files.slice(0, left)]);
  };

  return (
    <fieldset className="sell-media" data-sell-photos={photos.length} aria-describedby="sell-photos-hint">
      <legend className="type-body font-semibold">
        Photos <span className="text-paper-11 font-normal">(at least {MIN_PHOTOS}, up to {MAX_PHOTOS})</span>
      </legend>
      <p id="sell-photos-hint" className="type-body-sm text-paper-11">
        The front, the back and any wear. The first is the cover buyers see in the shop. The locker camera also photographs it at drop-off.
      </p>
      {error && (
        // The template's field error (elements/text-input): icon and words above the control, as on every other field.
        <p role="alert" id="photos-error" className="type-body-sm flex items-start gap-sp-1 font-semibold text-critical-11" data-sell-photos-error="">
          <Icon name="error" size="xs" className="mt-[0.2em]" />
          <span>
            <span className="sr-only">Error: </span>
            {error}
          </span>
        </p>
      )}
      <ul className="sell-media-grid" aria-label="Chosen photos">
        {photos.map((f, i) => (
          <li key={`${f.name}-${i}-${f.size}`} className="sell-media-tile" data-sell-photo-tile={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[i]} alt={`Photo ${i + 1}${i === 0 ? ", the cover" : ""}`} className="sell-media-img" />
            {i === 0 && <span className="sell-media-cover type-caption">Cover</span>}
            <div className="sell-media-actions">
              {i > 0 && (
                <button type="button" className="sell-media-btn type-caption" onClick={() => onChange([f, ...photos.filter((_, j) => j !== i)])} data-sell-photo-cover={i}>
                  Make cover
                </button>
              )}
              <button type="button" className="sell-media-btn sell-media-btn--icon" onClick={() => onChange(photos.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`} data-sell-photo-remove={i}>
                <Icon name="close" size="xs" />
              </button>
            </div>
          </li>
        ))}
        {left > 0 && (
          <li className="sell-media-tile sell-media-add">
            <label className="sell-media-add-label" data-sell-photo-add="">
              <Icon name="photographed" size="md" />
              <span className="type-body-sm font-semibold">{photos.length ? "Add more" : "Add photos"}</span>
              <span className="type-caption text-paper-11 tnum">{photos.length < MIN_PHOTOS ? `${MIN_PHOTOS - photos.length} more needed` : `${left} more allowed`}</span>
              <input
                ref={input}
                type="file"
                name="photos"
                multiple
                accept={PHOTO_TYPES.join(",")}
                className="sr-only"
                onChange={(e) => {
                  add(e.target.files);
                  e.target.value = "";
                }}
                data-sell-photo-input=""
              />
            </label>
          </li>
        )}
      </ul>
    </fieldset>
  );
}

export interface SellVideoProps {
  video: File | null;
  onChange: (video: File | null) => void;
  error?: string;
  onRefuse: (message: string) => void;
}

/** One optional video: choose, see it, remove. */
export function SellVideo({ video, onChange, error, onRefuse }: SellVideoProps) {
  const files = useMemo(() => (video ? [video] : []), [video]);
  const [url] = useObjectUrls(files);
  return (
    <div className="sell-media sell-media--video" data-sell-video={video ? "chosen" : "none"}>
      <span className="type-body font-semibold">
        Video <span className="text-paper-11 font-normal">(optional)</span>
      </span>
      <span className="type-body-sm text-paper-11">A short clip turning the item or showing it working. MP4, WebM or MOV, up to {MAX_VIDEO_MB} MB.</span>
      {error && (
        // The template's field error (elements/text-input): icon and words above the control, as on every other field.
        <p role="alert" id="video-error" className="type-body-sm flex items-start gap-sp-1 font-semibold text-critical-11" data-sell-video-error="">
          <Icon name="error" size="xs" className="mt-[0.2em]" />
          <span>
            <span className="sr-only">Error: </span>
            {error}
          </span>
        </p>
      )}
      {video && url ? (
        <div className="sell-media-video">
          <video src={url} controls muted playsInline preload="metadata" className="sell-media-video-el" data-sell-video-preview="" />
          <div className="sell-media-video-meta">
            <span className="type-body-sm">{video.name}</span>
            <button type="button" className="sell-media-btn type-caption" onClick={() => onChange(null)} data-sell-video-remove="">
              Remove video
            </button>
          </div>
        </div>
      ) : (
        <label className="sell-media-video-pick">
          <span className="sr-only">Choose a video</span>
          <input
            type="file"
            name="video"
            accept={VIDEO_TYPES.join(",")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const refused = refusedVideo(f);
              if (refused) return onRefuse(refused);
              onChange(f);
            }}
            data-sell-video-input=""
          />
        </label>
      )}
    </div>
  );
}
