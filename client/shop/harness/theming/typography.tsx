// Reference: design/references/shop/theming/typography/
//
// The shop type scale on its own (Phase 5D): each of the nine tokens as a real sentence in its
// own family and weight with its use printed (the small and the large column follow the
// viewport), a paragraph of body text, a form field at body size, and a price column in
// tabular figures beside the same prices in proportional figures.
const TOKENS = [
  { token: "display", cls: "type-display", use: "Landing hero, empty-state headline", sample: "Thrifted, lockered, yours" },
  { token: "title-1", cls: "type-title-1", use: "Page title", sample: "Find a deal on campus" },
  { token: "title-2", cls: "type-title-2", use: "Section heading", sample: "Ready for pickup today" },
  { token: "title-3", cls: "type-title-3", use: "Card title, dialog title", sample: "Engineering drafting set" },
  { token: "title-4", cls: "type-title-4", use: "Small heading, list group label", sample: "Your open orders" },
  { token: "body-lg", cls: "type-body-lg", use: "Lead paragraph, price on item detail", sample: "Drop it in a locker and we hold it until a buyer unlocks it." },
  { token: "body", cls: "type-body", use: "Body text, inputs, buttons", sample: "Pay from your wallet, get a six character code, unlock the locker at the kiosk." },
  { token: "body-sm", cls: "type-body-sm", use: "Secondary text, labels, table cells", sample: "Photographed on drop-off, Locker S-04" },
  { token: "caption", cls: "type-caption", use: "Timestamps, meta, legal", sample: "Listed 2 hours ago" },
] as const;

const PRICES = ["₱1,111.00", "₱888.00", "₱45.50", "₱12,340.75"];
const PROPORTIONAL = { fontVariantNumeric: "proportional-nums" } as const;

export default function TypographyHarness() {
  return (
    <main data-harness-ready className="min-h-screen bg-paper-1 px-4 py-8 text-paper-12 md:px-10 md:py-12">
      <header className="mb-10 max-w-3xl">
        <p className="type-body-sm mb-2 font-semibold uppercase tracking-wide text-paper-11">Shop theming</p>
        <h1 className="type-title-1 mb-3">Typography</h1>
        <p className="type-body text-paper-11">
          Nine named points in two families: Bricolage Grotesque for titles, Figtree for text. Each
          has a size and line height for small screens and for large screens (from 768px).
        </p>
      </header>

      <section aria-labelledby="scale" className="mb-12">
        <h2 id="scale" className="type-title-2 mb-4">The scale</h2>
        <ul className="divide-y divide-paper-6 border-y border-paper-6">
          {TOKENS.map((t) => (
            <li key={t.token} className="py-4">
              <p className="type-caption mb-1 text-paper-11">
                {t.token} · {t.use}
              </p>
              <p className={`${t.cls} break-words`} data-type={t.token}>
                {t.sample}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="para" className="mb-12 max-w-2xl">
        <h2 id="para" className="type-title-2 mb-4">A paragraph</h2>
        <h3 className="type-title-3 mb-2">How pickup works</h3>
        <p className="type-body mb-3">
          Once you pay, the item is held in a locker at the kiosk. You get a pickup code of six
          characters. Walk up, tap Buy, enter it, and the locker door opens for five seconds. If the
          item is not what was listed, you can ask for a refund while it is still on hold.
        </p>
        <p className="type-body-sm text-paper-11">Codes are single use and expire when the order closes.</p>
        <label className="type-body-sm mt-6 block font-semibold" htmlFor="field">
          Pickup code
        </label>
        <input
          id="field"
          data-input
          defaultValue="K7M2QX"
          className="type-body mt-1 w-full rounded-lg border border-paper-8 bg-paper-1 px-3 py-2"
        />
      </section>

      <section aria-labelledby="figures" className="max-w-2xl">
        <h2 id="figures" className="type-title-2 mb-1">Figures</h2>
        <p className="type-body-sm mb-4 text-paper-11">Tabular on the left, proportional on the right.</p>
        <div className="grid grid-cols-2 gap-6">
          <ul className="space-y-1">
            {PRICES.map((p) => (
              <li key={p} className="type-body-lg tnum text-right font-semibold" data-price="tabular">{p}</li>
            ))}
          </ul>
          <ul className="space-y-1">
            {PRICES.map((p) => (
              <li key={p} className="type-body-lg text-right font-semibold" data-price="proportional" style={PROPORTIONAL}>{p}</li>
            ))}
          </ul>
        </div>
        <p className="mt-4 flex gap-6">
          <span data-digits="tabular-1" className="type-body-lg tnum inline-block">1111</span>
          <span data-digits="tabular-8" className="type-body-lg tnum inline-block">8888</span>
          <span data-digits="prop-1" className="type-body-lg inline-block" style={PROPORTIONAL}>1111</span>
          <span data-digits="prop-8" className="type-body-lg inline-block" style={PROPORTIONAL}>8888</span>
        </p>
      </section>
    </main>
  );
}
