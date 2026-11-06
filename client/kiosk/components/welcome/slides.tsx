"use client";

// Reference: design/references/pages/kiosk-welcome/ (motion/attract-loop's one message at a time, each with its own picture;
// the messages are the admin's, from /kiosk-ads).
//
// Turns the admin's active kiosk_ad_slides into attract-loop slides, in the admin's order, each keeping its own duration:
// HOW_IT_WORKS gives one slide per step, RECENT_ITEMS the newest real listings, SAFETY its title and body, QR a code to
// the shop. Unreachable API: FALLBACK_SLIDES, the seeded rows' own content, so the loop never goes blank.

import type { ApiItem, ApiKioskAdSlide } from "@/lib/api-client";
import type { AttractSlide } from "@/components/attract-loop/attract-loop";
import { AttractArt } from "@/components/attract-art/attract-art";
import { InstructionArt } from "@/components/instruction-art/instruction-art";
import { QrBlock } from "@/components/qr-code/qr-code";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { formatPeso } from "@/components/price/format";

export const SHOP_URL = process.env.NEXT_PUBLIC_SHOP_URL ?? "http://localhost:3000";

const DEFAULT_MS = 16_000;

/** The seeded rows (Phase 4 §4.2), used only when GET /api/kiosk-ad-slides fails. No "verified": the system photographs. */
export const FALLBACK_SLIDES: ApiKioskAdSlide[] = [
  {
    id: "fallback-how",
    kind: "HOW_IT_WORKS",
    order: 0,
    active: true,
    durationMs: DEFAULT_MS,
    heading: "How UniThrift Works",
    content: {
      steps: [
        { n: "1", title: "List & rent a locker", body: "Sellers post an item from their phone and rent one of six physical slots." },
        { n: "2", title: "Photographed on drop-off", body: "A camera photographs the item the moment it's placed, the reference photo for later." },
        { n: "3", title: "Buyer picks up with a code", body: "Pay from your wallet, then unlock the locker right here with your pickup code." },
      ],
    },
  },
  { id: "fallback-recent", kind: "RECENT_ITEMS", order: 1, active: true, durationMs: DEFAULT_MS, heading: "Recently Listed on Campus", content: { limit: 4 } },
  {
    id: "fallback-safety",
    kind: "SAFETY",
    order: 2,
    active: true,
    durationMs: DEFAULT_MS,
    heading: "Built for Campus Safety",
    content: {
      title: "Skip the risky meet-up.",
      body: "Every item is photographed on drop-off and handed over through a locked locker: no meet-ups, no cash in hand.",
    },
  },
  {
    id: "fallback-qr",
    kind: "QR",
    order: 3,
    active: true,
    durationMs: DEFAULT_MS,
    heading: "Browse From Your Phone",
    content: { caption: "Scan to browse the full UniThrift catalogue anytime, from your own phone." },
  },
];

interface Step {
  n?: string;
  title?: string;
  body?: string;
}

const STEP_ART = [<AttractArt key="a" />, <InstructionArt key="p" name="place" />, <InstructionArt key="t" name="take" />];

function RecentArt({ items }: { items: ApiItem[] }) {
  return (
    <div className="wl-recent" data-recent-count={items.length}>
      {items.slice(0, 3).map((item) => (
        <figure key={item.id} className="wl-recent-card" data-recent-item={item.id}>
          <ItemPhoto src={item.imageUrl} title={item.title} category={item.category} loading="eager" />
          <figcaption>
            <span className="wl-recent-title type-body">{item.title}</span>
            <span className="wl-recent-price type-title-4">{formatPeso(Number(item.displayPrice ?? item.price))}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function slidesFromAdmin(rows: ApiKioskAdSlide[], recent: { items: ApiItem[]; total: number } | null): AttractSlide[] {
  const out: AttractSlide[] = [];
  for (const row of [...rows].filter((r) => r.active !== false).sort((a, b) => a.order - b.order)) {
    const ms = row.durationMs || DEFAULT_MS;
    const content = row.content ?? {};
    switch (row.kind) {
      case "HOW_IT_WORKS": {
        const steps = ((content.steps as Step[] | undefined) ?? []).filter((s) => s.title);
        steps.forEach((s, i) =>
          out.push({ id: `${row.id}-${i}`, title: s.title!, line: s.body ?? "", art: STEP_ART[i % STEP_ART.length], durationMs: ms }),
        );
        break;
      }
      case "RECENT_ITEMS": {
        const items = recent?.items ?? [];
        out.push({
          id: row.id,
          title: row.heading,
          line: items.length && recent
            ? `${plural(recent.total, "thing", "things")} for sale on UniThrift right now.`
            : "New listings appear here through the day.",
          art: items.length ? <RecentArt items={items} /> : <AttractArt />,
          durationMs: ms,
        });
        break;
      }
      case "SAFETY":
        out.push({
          id: row.id,
          title: (content.title as string | undefined) ?? row.heading,
          line: (content.body as string | undefined) ?? "",
          art: <InstructionArt name="close" />,
          durationMs: ms,
        });
        break;
      case "QR":
        out.push({
          id: row.id,
          title: row.heading,
          line: (content.caption as string | undefined) ?? "",
          art: <QrBlock value={SHOP_URL} label="Open the shop on your phone" />,
          durationMs: ms,
        });
        break;
    }
  }
  return out;
}
