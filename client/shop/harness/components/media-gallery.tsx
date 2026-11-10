"use client";

// Reference: design/references/components/media-gallery/
//
// Harness for the listing gallery (Phase 5E E11.3). Frames: three photos, eight photos (the rail scrolls), photos and a video
// (opened on the video slide), on the last slide (next disabled), one photo (no controls), no photo (an older listing), a
// broken photo. Live: ?live=item&id=<itemId> shows a real listing's own photos and video from GET /api/items/:id.
// ?motion=on (works spec only): drops QA mode's freeze before the galleries mount, so auto-advance runs (every `&every=` ms on
// the first frame, default 5000), as it does for a buyer; reduced motion still stops it.

import { useEffect, useState, type ReactNode } from "react";

import { MediaGallery, photosOfItem } from "@/components/media-gallery/media-gallery";
import { itemsApi, type ApiItem } from "@/lib/api-client";

const DIR = "/harness/imagery";
const JACKET = `${DIR}/jacket-3x4.jpg`;
const SNEAKER = `${DIR}/sneaker-4x3.jpg`;
const MUG = `${DIR}/mug-white-1x1.jpg`;
const CALC = `${DIR}/calculator-9x16.jpg`;
const CAPTURE = `${DIR}/capture-4x3.jpg`;
const VIDEO = `${DIR}/turning-item.webm`;
const THREE = [JACKET, SNEAKER, MUG];
const EIGHT = [JACKET, SNEAKER, MUG, CALC, CAPTURE, JACKET, SNEAKER, MUG];

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function Live({ id }: { id: string }) {
  const [item, setItem] = useState<ApiItem | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    itemsApi.getById(id).then((r) => setItem(r.item), (e: Error) => setError(e.message || "failed"));
  }, [id]);
  if (error) return <p className="type-body-sm text-critical-11" data-live-gallery="failed">{error}</p>;
  if (!item) return <p className="type-body-sm text-paper-11" data-live-gallery="loading">Loading the listing…</p>;
  return (
    <div data-live-gallery="ready" data-live-photos={JSON.stringify(photosOfItem(item))} data-live-video={item.videoUrl ?? ""}>
      <MediaGallery photos={photosOfItem(item)} videoUrl={item.videoUrl} title={item.title} category={item.category} />
    </div>
  );
}

export default function MediaGalleryHarness() {
  const [live, setLive] = useState<{ kind: string | null; id: string; every: number } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("motion") === "on") document.documentElement.removeAttribute("data-qa-mode");
    setLive({ kind: q.get("live"), id: q.get("id") ?? "", every: Number(q.get("every")) || 5000 });
  }, []);

  // The galleries mount once the query is read, so ?motion=on is in place before they decide whether to move.
  if (!live) return <main className="surface-default min-h-screen" />;

  if (live.kind === "item") {
    return (
      <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
        <div className="mx-auto max-w-md">
          <Live id={live.id} />
        </div>
      </main>
    );
  }

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Listing photos and video</h1>
        <p className="type-body text-paper-11">
          Every listing has at least three photos and may have a video. The buyer moves through them here; it moves on its own until they take over.
        </p>
      </header>
      <div className="grid gap-sp-7 sm:grid-cols-2 lg:grid-cols-4">
        <Frame id="three" label="Three photos">
          <MediaGallery photos={THREE} title="Denim jacket" category="Clothing" autoAdvanceMs={live.every} />
        </Frame>
        <Frame id="video" label="Photos and a video (on the video)">
          <MediaGallery photos={THREE} videoUrl={VIDEO} title="Denim jacket" category="Clothing" initial={3} />
        </Frame>
        <Frame id="eight" label="Eight photos, on the fifth">
          <MediaGallery photos={EIGHT} title="Scientific calculator" category="Tech" initial={4} />
        </Frame>
        <Frame id="last" label="On the last photo">
          <MediaGallery photos={THREE} title="White mug" category="Accessories" initial={2} />
        </Frame>
        <Frame id="one" label="One photo (an older listing)">
          <MediaGallery photos={[SNEAKER]} title="Red sneakers" category="Shoes" />
        </Frame>
        <Frame id="none" label="No photo (an older listing)">
          <MediaGallery photos={[]} title="Desk lamp" category="Tech" />
        </Frame>
        <Frame id="broken" label="A photo that did not load">
          <MediaGallery photos={["/media/items/000000000000000000000000.jpg", JACKET, MUG]} title="Denim jacket" category="Clothing" />
        </Frame>
      </div>
    </main>
  );
}
