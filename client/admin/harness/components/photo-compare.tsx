"use client";

// Reference: design/references/components/photo-compare/
//
// Harness for the admin's photo comparison. Verdicts: same item (APPROVED), unsure (PENDING), photo unusable (RETRY),
// different (REJECTED), no comparison. Missing photos: returned without a photo, not returned yet, no drop-off photo, a photo
// that fails to load. Several return photos (thumbnails). The slider mode at 50 %. Fixture photos are local files, so the
// frames are deterministic.

import { useEffect, useState, type ReactNode } from "react";

import { PhotoCompare } from "@/components/photo-compare/photo-compare";
import type { PhotoComparison, ReviewPhoto } from "@/lib/api-client";

const DROP: ReviewPhoto = { id: "cap-drop", url: "/harness/photo-compare/dropoff-4x3.jpg", createdAt: "2026-11-04T02:10:00.000Z" };
const SAME: ReviewPhoto = { id: "cap-ret-same", url: "/harness/photo-compare/dropoff-4x3.jpg", createdAt: "2026-11-05T07:40:00.000Z" };
const OTHER: ReviewPhoto = { id: "cap-ret-other", url: "/harness/photo-compare/other-4x3.jpg", createdAt: "2026-11-05T07:42:00.000Z" };
const BROKEN: ReviewPhoto = { id: "cap-broken", url: "/harness/photo-compare/missing.jpg", createdAt: "2026-11-05T07:45:00.000Z" };

const C = (decision: string, confidence: number, message: string): PhotoComparison => ({ decision, confidence, message });

function Frame({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <section data-frame={name} className="grid content-start gap-sp-2">
      <h2 className="type-caption font-semibold uppercase tracking-wide text-paper-11">{label}</h2>
      {children}
    </section>
  );
}

export default function PhotoCompareHarness() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const title = "Casio fx-991ES Plus calculator";

  return (
    <main className="min-h-screen bg-paper-2 p-sp-4 font-[family-name:var(--font-text)] text-paper-12 md:p-sp-6" data-harness-ready={ready ? "" : undefined}>
      <h1 className="type-title-3 mb-sp-5 font-[family-name:var(--font-title)]">components/photo-compare</h1>
      <div className="grid gap-sp-6 xl:grid-cols-2">
        <Frame name="approved" label="Same item (APPROVED)">
          <PhotoCompare title={title} dropOff={DROP} returns={[{ ...SAME, comparison: C("APPROVED", 91.4, "Return matches the drop-off photo") }]} />
        </Frame>
        <Frame name="rejected" label="Different (REJECTED)">
          <PhotoCompare title={title} dropOff={DROP} returns={[{ ...OTHER, comparison: C("REJECTED", 23.8, "Items do not match") }]} />
        </Frame>
        <Frame name="pending" label="Unsure (PENDING)">
          <PhotoCompare title={title} dropOff={DROP} returns={[OTHER]} comparison={C("PENDING", 61.2, "Needs a person to look")} />
        </Frame>
        <Frame name="retry" label="Photo unusable (RETRY)">
          <PhotoCompare title={title} dropOff={DROP} returns={[{ ...OTHER, comparison: C("RETRY", 0, "Image too dark") }]} />
        </Frame>
        <Frame name="no-comparison" label="Both photos, no comparison">
          <PhotoCompare title={title} dropOff={DROP} returns={[SAME]} />
        </Frame>
        <Frame name="slider" label="Slider at 50 %">
          <PhotoCompare title={title} dropOff={DROP} returns={[{ ...OTHER, comparison: C("REJECTED", 23.8, "Items do not match") }]} initialMode="slider" data-harness-slider="" />
        </Frame>
        <Frame name="several" label="Several return photos">
          <PhotoCompare
            title={title}
            dropOff={DROP}
            returns={[{ ...OTHER, comparison: C("REJECTED", 23.8, "Items do not match") }, { ...SAME, id: "cap-ret-2", comparison: C("APPROVED", 88, "Return matches the drop-off photo") }]}
          />
        </Frame>
        <Frame name="no-photo-return" label="Returned without a photo">
          <PhotoCompare title={title} dropOff={DROP} returns={[]} returnedWithoutPhoto />
        </Frame>
        <Frame name="not-returned" label="Not returned yet">
          <PhotoCompare title={title} dropOff={DROP} returns={[]} />
        </Frame>
        <Frame name="no-dropoff" label="No drop-off photo">
          <PhotoCompare title={title} dropOff={null} returns={[SAME]} />
        </Frame>
        <Frame name="broken" label="A photo that does not load">
          <PhotoCompare title={title} dropOff={DROP} returns={[BROKEN]} />
        </Frame>
      </div>
    </main>
  );
}
