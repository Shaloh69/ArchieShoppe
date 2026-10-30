// Reference: design/references/shop/theming/spacing-radius-shadow/
//
// The shop spacing, radius and elevation tokens on their own (Phase 5D): the spacing scale as
// measured bars (the bar's width is the token, so 390 shows the small column and 768 / 1440 the
// large), the seven radii, the surface roles on the page colour, the three shadows bare, and one
// composed example using gutter, padding, gap, radius and shadow together.
const SPACING = [
  ["sp-0", 0, 0, "reset"],
  ["sp-1", 4, 4, "icon to label"],
  ["sp-2", 8, 8, "chip gaps, label to field"],
  ["sp-3", 12, 12, "control padding, phone card gap"],
  ["sp-4", 16, 20, "page gutter, card padding"],
  ["sp-5", 20, 24, "card grid gap, between fields"],
  ["sp-6", 24, 32, "between related blocks"],
  ["sp-7", 32, 48, "between sections"],
  ["sp-8", 40, 64, "major section break"],
  ["sp-9", 48, 96, "page top, hero"],
] as const;

// Literal class names, so Tailwind sees every one of them.
const BAR: Record<string, string> = {
  "sp-0": "w-sp-0", "sp-1": "w-sp-1", "sp-2": "w-sp-2", "sp-3": "w-sp-3", "sp-4": "w-sp-4",
  "sp-5": "w-sp-5", "sp-6": "w-sp-6", "sp-7": "w-sp-7", "sp-8": "w-sp-8", "sp-9": "w-sp-9",
};
const PAD: Record<string, string> = {
  "sp-0": "p-sp-0", "sp-1": "p-sp-1", "sp-2": "p-sp-2", "sp-3": "p-sp-3", "sp-4": "p-sp-4",
  "sp-5": "p-sp-5", "sp-6": "p-sp-6", "sp-7": "p-sp-7", "sp-8": "p-sp-8", "sp-9": "p-sp-9",
};

const RADII = [
  ["square", "rounded-square", "0", "tables, full-bleed images"],
  ["tight", "rounded-tight", "4", "checkbox, tooltip"],
  ["control", "rounded-control", "10", "button, input, select"],
  ["card", "rounded-card", "14", "item card, wallet card"],
  ["panel", "rounded-panel", "20", "feature panels, galleries"],
  ["sheet", "rounded-sheet", "28", "modal, bottom sheet"],
  ["pill", "rounded-pill", "full", "chips, pills, avatars"],
] as const;

const SURFACES = [
  ["sunken", "surface-sunken", "Wells: filter bar, code display, empty slots"],
  ["raised", "surface-raised", "Cards at rest"],
  ["lifted", "surface-lifted", "A raised card hovered or dragged"],
  ["overlay", "surface-overlay", "Modal, popover, toast, bottom sheet"],
] as const;

const SHADOWS = [
  ["raised", "shadow-raised", "3 layers"],
  ["lifted", "shadow-lifted", "4 layers"],
  ["overlay", "shadow-overlay", "7 layers"],
] as const;

const CARDS = [
  { title: "Drafting set", price: "₱450.00", locker: "Locker S-02" },
  { title: "Calculus, 9th ed.", price: "₱320.00", locker: "Locker S-04" },
];

export default function SpacingRadiusShadowHarness() {
  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop theming</p>
        <h1 className="type-title-1 mb-sp-3">Spacing, radius, elevation</h1>
        <p className="type-body text-paper-11">
          Ten spacing steps on a 4px grid, the large ones growing from 768px; seven corner radii
          named by use; surfaces by role, with warm layered shadows lit from above.
        </p>
      </header>

      <section aria-labelledby="spacing" className="mb-sp-8 max-w-3xl">
        <h2 id="spacing" className="type-title-2 mb-sp-4">Spacing</h2>
        <ul className="surface-raised rounded-card divide-y divide-paper-5 px-sp-4">
          {SPACING.map(([token, small, large, use]) => (
            <li key={token} className="grid grid-cols-[4.5rem_1fr] items-center gap-sp-3 py-sp-3 md:grid-cols-[5rem_8rem_1fr]">
              <span className="type-body-sm tnum font-semibold">{token}</span>
              <span className="type-caption tnum text-paper-11 md:order-none">
                {small} / {large} px
                <span className="block md:hidden">{use}</span>
              </span>
              <span className="col-span-2 flex items-center gap-sp-3 md:col-span-1">
                <span className={`${BAR[token]} block h-sp-3 rounded-tight bg-tag-9`} data-bar={token} />
                <span className="type-caption hidden text-paper-11 md:inline">{use}</span>
              </span>
              <span className={`${PAD[token]} invisible absolute`} data-space={token} aria-hidden />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="radius" className="mb-sp-8">
        <h2 id="radius" className="type-title-2 mb-sp-4">Radius</h2>
        <ul className="grid grid-cols-2 gap-sp-3 sm:grid-cols-4 md:gap-sp-5 lg:grid-cols-7">
          {RADII.map(([token, cls, value, use]) => (
            <li key={token}>
              <div className={`${cls} h-sp-9 min-h-12 border-2 border-tag-9 bg-tag-3`} data-radius={token} />
              <p className="type-body-sm mt-sp-2 font-semibold">
                {token} <span className="tnum font-normal text-paper-11">{value}</span>
              </p>
              <p className="type-caption text-paper-11">{use}</p>
            </li>
          ))}
        </ul>
        <div className="mt-sp-5 flex items-center gap-sp-3">
          <span className="rounded-pill inline-block size-10 bg-tag-9" data-radius-probe="pill" />
          <span className="type-body-sm text-paper-11">pill on a 40px box: a full circle</span>
        </div>
      </section>

      <section aria-labelledby="elevation" className="mb-sp-8">
        <h2 id="elevation" className="type-title-2 mb-sp-2">Elevation</h2>
        <p className="type-body-sm mb-sp-5 max-w-2xl text-paper-11">
          The page is the default surface. Wells sink below it, cards rise above it, overlays float
          over everything.
        </p>
        <ul className="grid grid-cols-1 gap-sp-5 sm:grid-cols-2 lg:grid-cols-4">
          {SURFACES.map(([role, cls, use]) => (
            <li key={role} className={`${cls} rounded-card p-sp-4`} data-surface={role}>
              <p className="type-title-4">{role}</p>
              <p className="type-body-sm mt-sp-1 text-paper-11">{use}</p>
            </li>
          ))}
        </ul>
        <ul className="mt-sp-6 grid grid-cols-3 gap-sp-5">
          {SHADOWS.map(([role, cls, layers]) => (
            <li key={role} className="text-center">
              <div className={`${cls} rounded-card mx-auto h-20 max-w-48 bg-paper-1`} data-shadow={role} />
              <p className="type-body-sm mt-sp-3 font-semibold">shadow-{role}</p>
              <p className="type-caption text-paper-11">{layers}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="in-use" className="max-w-xl">
        <h2 id="in-use" className="type-title-2 mb-sp-2">In use</h2>
        <p className="type-body-sm mb-sp-5 text-paper-11">
          A sunken filter well, two raised cards on the page with the card gap, an image inset by
          sp-1 so its corner is control (card 14 minus 4), and an overlay toast.
        </p>
        <div className="surface-sunken rounded-control mb-sp-5 flex gap-sp-2 p-sp-2">
          {["All", "Books", "Tools"].map((c, i) => (
            <span key={c} className={`type-body-sm rounded-pill px-sp-3 py-sp-1 ${i === 0 ? "bg-paper-12 text-paper-1" : "bg-paper-1"}`}>
              {c}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-sp-3 md:gap-sp-5">
          {CARDS.map((c, i) => (
            <article key={c.title} className={`${i === 1 ? "surface-lifted" : "surface-raised"} rounded-card p-sp-1`}>
              <div className="rounded-control aspect-[4/3] bg-paper-4" data-inset-image />
              <div className="px-sp-3 pb-sp-3 pt-sp-2">
                <h3 className="type-title-4">{c.title}</h3>
                <p className="type-body tnum font-semibold">{c.price}</p>
                <p className="type-caption text-paper-11">{c.locker}{i === 1 ? " · hovered" : ""}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="surface-overlay rounded-card mt-sp-6 flex items-center gap-sp-3 p-sp-4" data-overlay-example>
          <span className="rounded-pill size-sp-3 shrink-0 bg-positive-9" />
          <p className="type-body-sm">Saved to your wishlist</p>
        </div>
      </section>

      {/* The scrapped layer's own tokens, measured by the works spec: they must stay untouched. */}
      <div aria-hidden className="invisible absolute left-0 top-0 size-4 rounded-lg shadow-md" style={{ padding: "var(--space-base)" }} data-legacy />
    </main>
  );
}
