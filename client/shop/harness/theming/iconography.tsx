"use client";

// Reference: design/references/shop/theming/iconography/
//
// The shop icon style on its own (Phase 5D): the five sizes with the weight each takes and the
// stroke it renders (Apple SF scales, ref-03), the four weights in use, the outline to fill
// switch on a tab bar and a saved toggle (Apple variants, ref-04), our three glyphs on the 24
// grid with the live area marked (M3, ref-01/02) and beside their Phosphor neighbours (ref-05),
// the meaning map, the tones on the three papers, and the icon button in every state.
import { Camera, Lockers, Minus, Storefront, Tote, Wallet } from "@phosphor-icons/react";
import { useState } from "react";

import { SearchIcon } from "@/components/icons";
import { Kiosk, LockerDoor, LockerOpen } from "@/components/icon/glyphs";
import { Icon, IconButton, type IconSize, type IconWeight, resolveWeight } from "@/components/icon/icon";
import { ICONS, type IconName } from "@/components/icon/map";

const STROKE: Record<string, number> = { regular: 16, bold: 24 };

const SIZES: [IconSize, number, string, string][] = [
  ["xs", 16, "type-caption", "Chips, pills, captions"],
  ["sm", 20, "type-body", "Body text, buttons, inputs"],
  ["md", 24, "type-title-4", "Nav, tab bar, icon buttons"],
  ["lg", 32, "type-title-3", "List leads, feature tiles"],
  ["xl", 48, "type-title-2", "Empty states, confirmations"],
];

const WEIGHTS: IconWeight[] = ["regular", "bold", "fill", "duotone"];

const TABS: [IconName, string][] = [
  ["browse", "Browse"],
  ["saved", "Saved"],
  ["locker", "Locker"],
  ["account", "Account"],
];

const OURS = [
  ["LockerDoor", LockerDoor, "locker"],
  ["LockerOpen", LockerOpen, "locker open, pickup"],
  ["Kiosk", Kiosk, "kiosk"],
] as const;

const NEIGHBOURS = [Lockers, Storefront, Camera, LockerDoor, LockerOpen, Kiosk];

const TONES: [string, string][] = [
  ["default", "text-paper-12"],
  ["muted", "text-paper-11"],
  ["success", "text-positive-11"],
  ["warning", "text-caution-11"],
  ["error", "text-critical-11"],
  ["info", "text-notice-11"],
];
const TONE_ICON: Record<string, IconName> = {
  default: "locker", muted: "hold", success: "success", warning: "warning", error: "error", info: "info",
};
const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

/** The 24 grid at 10x with the live area (24..232 of 256) marked, as M3's figures. */
function GridFigure({ glyph: G, name }: { glyph: typeof LockerDoor; name: string }) {
  const lines = Array.from({ length: 25 }, (_, i) => i * 10);
  return (
    <figure className="w-[240px]">
      <div className="relative size-[240px] bg-paper-1">
        <svg aria-hidden className="absolute inset-0 text-paper-6" viewBox="0 0 240 240">
          {lines.map((p) => (
            <g key={p} stroke="currentColor" strokeWidth="1">
              <line x1={p} y1="0" x2={p} y2="240" />
              <line x1="0" y1={p} x2="240" y2={p} />
            </g>
          ))}
          <rect x="22.5" y="22.5" width="195" height="195" fill="var(--color-tag-3)" fillOpacity="0.6" stroke="var(--color-tag-8)" strokeDasharray="4 3" />
        </svg>
        <G className="absolute inset-0 size-[240px] text-paper-12" aria-hidden weight="regular" data-grid-glyph={name} />
      </div>
      <figcaption className="type-body-sm mt-sp-2 font-semibold">{name}</figcaption>
    </figure>
  );
}

export default function IconographyHarness() {
  const [tab, setTab] = useState<IconName>("browse");
  const [saved, setSaved] = useState(false);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop theming</p>
        <h1 className="type-title-1 mb-sp-3">Iconography</h1>
        <p className="type-body text-paper-11">
          Phosphor, round caps and soft corners, on one 256 grid. Five sizes tied to the type, two
          line weights, the fill twin when something is selected, and a marigold second ink for the
          big ones. Three glyphs of our own: the locker, the open locker, the kiosk.
        </p>
      </header>

      <section aria-labelledby="sizes" className="mb-sp-8 max-w-3xl">
        <h2 id="sizes" className="type-title-2 mb-sp-4">Sizes</h2>
        <ul className="surface-raised rounded-card divide-y divide-paper-5 px-sp-4">
          {SIZES.map(([size, px, type, use]) => {
            const w = resolveWeight(size);
            const stroke = ((STROKE[w] ?? 16) * px) / 256;
            return (
              <li key={size} className="grid grid-cols-[3.5rem_1fr] items-center gap-sp-3 py-sp-3 md:grid-cols-[4rem_12rem_1fr]">
                <span className="flex items-center justify-center" data-size-cell={size}>
                  <Icon glyph={Minus} size={size} className="text-paper-12" />
                </span>
                <span className="type-caption tnum text-paper-11">
                  <span className="type-body-sm font-semibold text-paper-12">icon-{size}</span> {px} px · {w}
                  {w === "duotone" ? " (front 16)" : ""} · {stroke.toFixed(2).replace(/0$/, "")} px stroke
                </span>
                <span className={`col-span-2 flex items-center gap-sp-2 md:col-span-1 ${type}`}>
                  <Icon name="wallet" size={size} />
                  <span>Wallet</span>
                  <span className="type-caption text-paper-11">{use}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="weights" className="mb-sp-8">
        <h2 id="weights" className="type-title-2 mb-sp-2">Weights</h2>
        <p className="type-body-sm mb-sp-5 max-w-2xl text-paper-11">
          Regular beside body text, bold beside semibold labels and at 16 px, fill when selected,
          duotone from 32 px. Thin and light are never used.
        </p>
        <div className="surface-raised rounded-card overflow-x-auto p-sp-4">
          <table className="w-full min-w-[20rem] border-collapse text-left">
            <thead>
              <tr>
                <th className="type-caption pb-sp-3 font-semibold text-paper-11" scope="col">Glyph</th>
                {WEIGHTS.map((w) => (
                  <th key={w} className="type-caption pb-sp-3 text-center font-semibold text-paper-11" scope="col">{w}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {([["Tote", Tote], ["LockerDoor", LockerDoor], ["Wallet", Wallet]] as const).map(([n, G]) => (
                <tr key={n} className="border-t border-paper-5">
                  <th className="type-body-sm py-sp-3 font-semibold" scope="row">{n}</th>
                  {WEIGHTS.map((w) => (
                    <td key={w} className="py-sp-3 text-center">
                      <Icon glyph={G} size="lg" weight={w} className="inline-block" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="selected" className="mb-sp-8 max-w-xl">
        <h2 id="selected" className="type-title-2 mb-sp-2">Outline at rest, fill when selected</h2>
        <p className="type-body-sm mb-sp-5 text-paper-11">The glyph changes, not only its colour.</p>
        <div role="tablist" aria-label="Shop sections" className="surface-raised rounded-card grid grid-cols-4 p-sp-1">
          {TABS.map(([name, label]) => {
            const on = tab === name;
            return (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(name)}
                data-tab={name}
                className={`rounded-control flex min-h-14 flex-col items-center justify-center gap-sp-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper-12 ${on ? "text-paper-12" : "text-paper-11"}`}
              >
                <Icon name={name} size="md" selected={on} />
                <span className={`type-caption ${on ? "font-semibold" : ""}`}>{label}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-sp-5 flex items-center gap-sp-3">
          <IconButton name="saved" label="Save Drafting set" pressed={saved} onClick={() => setSaved((s) => !s)} data-toggle="saved" />
          <span className="type-body-sm text-paper-11" aria-live="polite">{saved ? "Saved" : "Not saved"}</span>
        </div>
      </section>

      <section aria-labelledby="ours" className="mb-sp-8">
        <h2 id="ours" className="type-title-2 mb-sp-2">Our glyphs</h2>
        <p className="type-body-sm mb-sp-5 max-w-2xl text-paper-11">
          Drawn on Phosphor&apos;s grid with its stroke and corners, ink inside the live area
          (shaded), so they sit beside the library without standing out.
        </p>
        <div className="flex flex-wrap gap-sp-5">
          {OURS.map(([n, G]) => (
            <GridFigure key={n} glyph={G} name={n} />
          ))}
        </div>
        <div className="surface-raised rounded-card mt-sp-6 flex flex-wrap items-center gap-sp-5 p-sp-4" data-neighbours>
          {NEIGHBOURS.map((G) => (
            <Icon key={G.displayName} glyph={G} size="md" label={G.displayName} />
          ))}
          <span className="type-caption text-paper-11">Lockers, Storefront, Camera (Phosphor) · LockerDoor, LockerOpen, Kiosk (ours)</span>
        </div>
        <ul className="mt-sp-5 grid gap-sp-3 sm:grid-cols-3">
          {OURS.map(([n, G, meaning]) => (
            <li key={n} className="flex items-center gap-sp-3">
              {(["regular", "bold", "fill", "duotone"] as const).map((w) => (
                <G key={w} aria-hidden weight={w} className={`size-icon-lg ${w === "duotone" ? "icon-duotone" : ""}`} data-ours={n} data-ours-weight={w} />
              ))}
              <span className="type-caption text-paper-11">{meaning}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="map" className="mb-sp-8">
        <h2 id="map" className="type-title-2 mb-sp-2">One meaning, one glyph</h2>
        <p className="type-body-sm mb-sp-5 max-w-2xl text-paper-11">
          Pages ask for a meaning, never a glyph. Items are photographed on drop-off, never
          &quot;verified&quot;: they get the camera, not a seal.
        </p>
        <ul className="grid grid-cols-2 gap-sp-2 sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(ICONS) as IconName[]).map((name) => (
            <li key={name} className="surface-raised rounded-control flex items-center gap-sp-2 px-sp-3 py-sp-2">
              <Icon name={name} size="sm" />
              <span className="type-body-sm">{name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tones" className="mb-sp-8">
        <h2 id="tones" className="type-title-2 mb-sp-2">Tones on paper</h2>
        <p className="type-body-sm mb-sp-5 max-w-2xl text-paper-11">
          Every tone keeps 3:1 against the three papers. Each status has its own shape, so colour is
          never the only signal.
        </p>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card border border-paper-5 p-sp-4`} data-paper={paper}>
              <p className="type-caption mb-sp-3 font-semibold text-paper-11">{paper}</p>
              <ul className="grid grid-cols-3 gap-sp-3">
                {TONES.map(([tone, cls]) => (
                  <li key={tone} className="flex flex-col items-center gap-sp-1">
                    <Icon name={TONE_ICON[tone]} size="md" label={tone} className={cls} data-tone={tone} />
                    <span className="type-caption text-paper-11">{tone}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="buttons" className="mb-sp-8 max-w-3xl">
        <h2 id="buttons" className="type-title-2 mb-sp-2">Icon buttons</h2>
        <p className="type-body-sm mb-sp-5 text-paper-11">
          A 44 px hit area, the name on the button, the icon hidden from screen readers.
        </p>
        <ul className="surface-raised rounded-card grid grid-cols-3 gap-sp-3 p-sp-4 sm:grid-cols-5" aria-label="Icon button states">
          {[
            ["rest", ""],
            ["hover", "bg-paper-4"],
            ["focus-visible", "outline-2 outline-offset-2 outline-paper-12"],
            ["active", "bg-paper-5"],
            ["disabled", ""],
          ].map(([state, cls]) => (
            <li key={state} className="flex flex-col items-center gap-sp-1">
              <IconButton name="filter" label={`Filter (${state})`} className={cls} disabled={state === "disabled"} tabIndex={-1} data-state={state} />
              <span className="type-caption text-paper-11">{state}</span>
            </li>
          ))}
        </ul>
        <div className="mt-sp-5 flex items-center gap-sp-2" data-live-buttons>
          <IconButton name="search" label="Search" data-live="search" />
          <IconButton name="filter" label="Filter" data-live="filter" />
          <IconButton name="sort" label="Sort" data-live="sort" />
          <IconButton name="notifications" label="Notifications" disabled data-live="notifications" />
          <IconButton name="close" label="Close" data-live="close" />
        </div>
        <p className="type-body-sm mt-sp-5 flex items-center gap-sp-2" data-decorative>
          <Icon name="photographed" size="sm" />
          Photographed on drop-off
        </p>
        <p className="mt-sp-2 flex items-center gap-sp-2">
          <Icon name="hold" size="sm" label="Held for you" className="text-caution-11" data-labelled />
          <span className="type-body-sm tnum">14:52</span>
        </p>
      </section>

      {/* The scrapped layer's own icon, measured by the works spec: it must stay untouched. */}
      <span aria-hidden className="invisible absolute left-0 top-0" data-legacy>
        <SearchIcon />
      </span>
    </main>
  );
}
