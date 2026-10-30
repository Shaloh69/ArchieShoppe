"use client";

// Reference: design/references/shop/theming/imagery/
//
// The shop imagery style on its own (Phase 5D): the three frame ratios and their jobs (M2 aspect
// ratios, ref-01); an item's photo loading, loaded, without a photo and broken, in cover and in
// contain (Wolt BlurHash, ref-02); the hairline over a white product; the category glyphs that
// stand in for a missing photo; the kiosk's drop-off print; the spot style in its three registers
// (Atlassian spots, ref-03) and an empty state composed as M2's (ref-04). The photos are our own
// fixtures (qa/fixtures/imagery/make_photos.py). With ?item=<id>, a live cell shows that item's
// real photo from the API (the works spec drives it).
import { useEffect, useState } from "react";

import { CapturePrint } from "@/components/imagery/capture-print";
import { ItemPhoto, ItemPhotoFrame } from "@/components/imagery/item-photo";
import { LockerSpot, type SpotRegister, type SpotSize } from "@/components/imagery/spot";
import { API_BASE } from "@/lib/api-client";

const DIR = "/harness/imagery";

const RATIOS = [
  ["aspect-item", "3:4", "An item's photo", "Cards and the item page. Phones shoot 3:4 portrait, so a seller's photo is cropped least."],
  ["aspect-thumb", "1:1", "Thumbnail", "Rows: orders, receipts, wallet lines."],
  ["aspect-capture", "4:3", "Drop-off photo", "The kiosk camera's own ratio, never cropped."],
] as const;

const PHOTOS = [
  ["jacket-3x4.jpg", "Denim jacket", "Clothing", "3:4 phone shot"],
  ["sneaker-4x3.jpg", "Red sneakers", "Shoes", "4:3 landscape"],
  ["mug-white-1x1.jpg", "White mug", "Accessories", "White on white"],
  ["calculator-9x16.jpg", "Scientific calculator", "Tech", "9:16 screenshot"],
] as const;

const CATEGORIES = ["Clothing", "Shoes", "Tech", "Accessories", "Books"] as const;

const REGISTERS: [SpotRegister, string][] = [
  ["clarify", "Clarify a state: paper inks only"],
  ["encourage", "Encourage an action: marigold on the thing to act on"],
  ["celebrate", "Celebrate: marigold, green and burst lines"],
];
const SPOT_SIZES: SpotSize[] = ["sm", "md", "lg"];

interface LiveItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string | null;
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-sp-8">
      <h2 id={id} className="type-title-2 mb-sp-2">
        {title}
      </h2>
      {intro && <p className="type-body-sm mb-sp-5 max-w-2xl text-paper-11">{intro}</p>}
      {children}
    </section>
  );
}

function Caption({ title, note }: { title: string; note: string }) {
  return (
    <figcaption className="mt-sp-2">
      <span className="type-body-sm block font-semibold">{title}</span>
      <span className="type-caption block text-paper-11">{note}</span>
    </figcaption>
  );
}

export default function ImageryHarness() {
  const [live, setLive] = useState<LiveItem | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("item");
    if (!id) return;
    fetch(`${API_BASE}/api/items/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((body) => setLive(body.item))
      .catch((e: Error) => setLiveError(e.message));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop theming</p>
        <h1 className="type-title-1 mb-sp-3">Imagery</h1>
        <p className="type-body text-paper-11">
          Three frames, each with one job. The frame is there before the photo, on warm paper, and the
          photo fades in over it. A seller&apos;s photo is shown as it was taken: no filter, no grade.
          An item without a photo says so. Spot illustrations are flat, in a few inks, slightly out
          of register like a two-colour print.
        </p>
      </header>

      {(live || liveError) && (
        <Section id="live" title="Live item" intro="This item, as the API returns it.">
          {live ? (
            <figure className="w-[240px]" data-live-item={live.id}>
              <ItemPhoto src={live.imageUrl} title={live.title} category={live.category} loading="eager" />
              <Caption title={live.title} note={live.imageUrl ?? "no imageUrl"} />
            </figure>
          ) : (
            <p className="type-body-sm text-critical-11" data-live-error>
              {liveError}
            </p>
          )}
        </Section>
      )}

      <Section id="ratios" title="Frames" intro="Three ratios from one standard list, each with one job. The photo fills its frame; the frame never follows the photo.">
        <div className="flex flex-wrap items-end gap-sp-5">
          {RATIOS.map(([cls, label, title, note]) => (
            <figure key={cls} className="w-[200px]">
              <div className={`${cls} flex items-center justify-center rounded-tight border-2 border-tag-9 bg-paper-1`} data-ratio-frame={cls}>
                <span className="type-title-3 tnum text-tag-11">{label}</span>
              </div>
              <Caption title={title} note={note} />
            </figure>
          ))}
        </div>
      </Section>

      <Section id="states" title="An item's photo" intro="Loading holds the final frame on paper-3. Loaded fades in. No photo and a broken link show the category and say what is missing.">
        <div className="grid max-w-4xl grid-cols-2 gap-sp-4 md:grid-cols-4">
          <figure data-forced-loading>
            <ItemPhotoFrame state="loading" src={`${DIR}/jacket-3x4.jpg`} title="Denim jacket" category="Clothing" />
            <Caption title="Loading" note="The frame, before the photo" />
          </figure>
          <figure data-cell="loaded">
            <ItemPhoto src={`${DIR}/jacket-3x4.jpg`} title="Denim jacket" category="Clothing" loading="eager" />
            <Caption title="Loaded" note="3:4 phone shot, cover" />
          </figure>
          <figure data-cell="none">
            <ItemPhoto src={null} title="Desk lamp" category="Tech" />
            <Caption title="No photo" note="Most items, today" />
          </figure>
          <figure data-cell="broken">
            {/* A /media link to a file the API does not have: a real 404 through the /media proxy. */}
            <ItemPhoto src="/media/items/000000000000000000000000.jpg" title="Denim jacket" category="Clothing" loading="eager" />
            <Caption title="Broken" note="The link failed" />
          </figure>
        </div>
      </Section>

      <Section id="fit" title="Cover and contain" intro="Cards crop to fill (cover). The item page shows the whole photo on a mat (contain), so nothing of the item is cut off.">
        {(["cover", "contain"] as const).map((fit) => (
          <div key={fit} className="mb-sp-5">
            <h3 className="type-title-4 mb-sp-3">{fit}</h3>
            <div className="grid max-w-4xl grid-cols-2 gap-sp-4 md:grid-cols-4">
              {PHOTOS.map(([file, title, category, note]) => (
                <figure key={file} data-fit-cell={`${fit}-${file}`}>
                  <ItemPhoto src={`${DIR}/${file}`} title={title} category={category} fit={fit} loading="eager" />
                  <Caption title={title} note={note} />
                </figure>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section id="hairline" title="Hairline" intro="A 1 px inset edge in ink at 10 %, drawn over the photo, so a white product keeps its edge on paper.">
        <div className="flex flex-wrap gap-sp-5">
          {(["bg-paper-1", "bg-paper-2"] as const).map((bg) =>
            [true, false].map((on) => (
              <figure key={`${bg}-${on}`} className={`${bg} w-[160px] rounded-card p-sp-3`} data-hairline-cell={`${bg}-${on ? "on" : "off"}`}>
                <ItemPhoto src={`${DIR}/mug-white-1x1.jpg`} title="White mug" category="Accessories" hairline={on} loading="eager" />
                <Caption title={on ? "With hairline" : "Without"} note={bg.replace("bg-", "on ")} />
              </figure>
            )),
          )}
        </div>
      </Section>

      <Section id="fallback" title="No photo, by category" intro="The category's glyph in two inks. In a thumbnail, the glyph alone; the words move to its name.">
        <div className="grid max-w-4xl grid-cols-2 gap-sp-4 md:grid-cols-5">
          {CATEGORIES.map((c) => (
            <figure key={c} data-fallback={c}>
              <ItemPhoto src={null} title={`A ${c.toLowerCase()} item`} category={c} />
              <Caption title={c} note={c === "Books" ? "Not a category yet: the tag" : "No photo yet"} />
            </figure>
          ))}
        </div>
        <ul className="surface-raised mt-sp-5 max-w-md divide-y divide-paper-5 rounded-card px-sp-4">
          {[
            [`${DIR}/sneaker-4x3.jpg`, "Red sneakers", "Shoes", "₱450"],
            [null, "Desk lamp", "Tech", "₱750"],
            [`${DIR}/jacket-3x4.jpg`, "Denim jacket", "Clothing", "₱600"],
          ].map(([src, title, category, price]) => (
            <li key={title} className="flex items-center gap-sp-3 py-sp-3" data-thumb-row={title}>
              <div className="w-[56px] shrink-0">
                <ItemPhoto src={src} title={title!} category={category} ratio="thumb" loading="eager" />
              </div>
              <span className="type-body flex-1">{title}</span>
              <span className="type-body tnum font-semibold">{price}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="print" title="Drop-off photo" intro="The kiosk's own photo, as a print: 4:3, a paper mat, the caption in the bottom margin. Photographed on drop-off, never 'verified'.">
        <CapturePrint src={`${DIR}/capture-4x3.jpg`} takenAt="2026-10-28T09:14:00+08:00" alt="Paperback in locker S-04" className="w-[300px] max-w-full" />
      </Section>

      <Section id="spots" title="Spot illustrations" intro="Flat, few inks, the inks say what the picture is for. Line in the icon ink with round caps; fills out of register by a hair.">
        {REGISTERS.map(([register, note]) => (
          <div key={register} className="mb-sp-5" data-register-row={register}>
            <h3 className="type-title-4">{register}</h3>
            <p className="type-caption mb-sp-3 text-paper-11">{note}</p>
            <div className="flex flex-wrap items-end gap-sp-5">
              {SPOT_SIZES.map((size) => (
                <figure key={size} className="flex flex-col items-center">
                  <LockerSpot register={register} size={size} />
                  <figcaption className="type-caption tnum mt-sp-1 text-paper-11">spot-{size}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section id="empty" title="Composed as an empty state" intro="The spot above a short heading, a line or two, and one action, centred; never wider than the text.">
        <div className="surface-raised flex max-w-md flex-col items-center rounded-panel px-sp-5 py-sp-7 text-center" data-empty-specimen>
          <LockerSpot register="encourage" size="md" />
          <h3 className="type-title-3 mt-sp-4">Your locker is empty</h3>
          <p className="type-body-sm mt-sp-2 max-w-[36ch] text-paper-11">
            List something you no longer use. You drop it off at the kiosk and a buyer picks it up.
          </p>
          {/* Specimen only: the real button is shop/elements/button. */}
          <span className="type-body mt-sp-5 rounded-control bg-paper-12 px-sp-5 py-sp-3 font-semibold text-paper-1">Sell an item</span>
        </div>
      </Section>
    </main>
  );
}
