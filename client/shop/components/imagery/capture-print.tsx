"use client";

// Reference: design/references/shop/theming/imagery/
//
// The kiosk's own drop-off photo, presented as a photo print: 4:3 (the USB cameras' ratio, M2
// aspect ratios, ref-01), a paper mat with a wider bottom margin carrying the caption. It reads as
// taken by the locker, not by the seller. It says "Photographed on drop-off", never "Verified" (G5).
import { Icon } from "@/components/icon/icon";
import { photoUrl } from "./item-photo";

const DATE = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "Asia/Manila",
});

export interface CapturePrintProps {
  src: string;
  /** When the kiosk took it (CameraCapture.createdAt). */
  takenAt: string | Date;
  /** What the photo shows, e.g. the item's title. */
  alt: string;
  className?: string;
}

export function CapturePrint({ src, takenAt, alt, className = "" }: CapturePrintProps) {
  const when = new Date(takenAt);
  return (
    <figure className={`rounded-tight bg-paper-1 px-sp-2 pt-sp-2 shadow-raised ${className}`} data-capture-print>
      <div className="photo-hairline aspect-capture overflow-hidden bg-paper-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(src)} alt={alt} className="size-full object-cover" decoding="async" />
      </div>
      <figcaption className="type-caption flex h-[32px] items-center gap-sp-1 text-paper-11">
        <Icon name="photographed" size="xs" />
        <span>Photographed on drop-off</span>
        <time className="tnum ml-auto" dateTime={when.toISOString()}>
          {DATE.format(when)}
        </time>
      </figcaption>
    </figure>
  );
}
