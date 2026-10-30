// Reference: design/references/shop/theming/palette/
//
// The shop palette on its own (Phase 5D): every step of every scale, the text colour each
// solid carries, which step does which job (ref-01), and every text/background pair the
// palette promises with its ratio. Swatches paint from the CSS variable, not the hex, so a
// token the app failed to ship shows as a hole; the label is the generated hex the works
// spec compares the computed colour against.
import tokens from "@unithrift/design-system/themes/shop.tokens.json";

type Scale = keyof typeof tokens.scales;

const ROLES: Record<Scale, string> = {
  paper: "Neutral. Backgrounds, borders and text; step 12 is the ink.",
  tag: "Signature marigold, the price tag. Big confident fills carrying ink text.",
  positive: "Verified, ready for pickup, top-up approved.",
  caution: "Pending review, hold expiring. Orange, never the signature yellow.",
  critical: "Rejected, refund denied, errors.",
  notice: "System information, in progress.",
  discovery: "New listings, the tutorial, new features.",
};

const STEP_JOBS = [
  [1, "App background"],
  [2, "Subtle background"],
  [3, "Component background"],
  [4, "Hovered component"],
  [5, "Selected component"],
  [6, "Subtle border, separators"],
  [7, "Element border"],
  [8, "Interactive border, 3:1"],
  [9, "Solid fill"],
  [10, "Hovered solid"],
  [11, "Low-contrast text"],
  [12, "High-contrast text"],
] as const;

const SCALES = Object.keys(tokens.scales) as Scale[];
const STEPS = Array.from({ length: 12 }, (_, i) => i + 1);

const cssVar = (token: string) => `var(--color-${token})`;

export default function PaletteHarness() {
  return (
    <main data-harness-ready className="min-h-screen bg-paper-1 px-4 py-8 text-paper-12 md:px-10 md:py-12">
      <header className="mb-10 max-w-3xl">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-paper-11">Shop theming</p>
        <h1 className="mb-3 text-3xl font-bold md:text-4xl">Palette</h1>
        <p className="text-paper-11">
          Seven 12-step scales. Each step has one job, so a component picks a step by what it is
          for, never a hex. Generated and WCAG-checked by{" "}
          <code className="rounded bg-paper-3 px-1">build_shop_palette.py</code>.
        </p>
      </header>

      <section aria-labelledby="scales" className="mb-12">
        <h2 id="scales" className="mb-4 text-xl font-bold">Scales</h2>
        <div className="space-y-6">
          {SCALES.map((name) => {
            const scale = tokens.scales[name] as Record<string, string>;
            const on = (tokens.on as Record<string, string>)[name];
            return (
              <div key={name} className="rounded-xl border border-paper-6 bg-paper-2 p-4">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold">{name}</h3>
                  <p className="text-sm text-paper-11">{ROLES[name]}</p>
                </div>
                <ol className="grid grid-cols-6 gap-1.5 md:grid-cols-12">
                  {STEPS.map((step) => (
                    <li key={step}>
                      <div
                        className="h-12 rounded-md border border-paper-6"
                        data-expected={scale[step]}
                        data-token={`${name}-${step}`}
                        style={{ background: cssVar(`${name}-${step}`) }}
                      />
                      <p className="mt-1 text-xs font-semibold">{step}</p>
                      <p className="font-mono text-[10px] text-paper-11">{scale[step]}</p>
                    </li>
                  ))}
                </ol>
                <div
                  className="mt-3 inline-flex items-center gap-3 rounded-lg px-4 py-2 font-semibold"
                  data-expected={on}
                  data-token={`on-${name}`}
                  style={{ background: cssVar(`${name}-9`), color: cssVar(`on-${name}`) }}
                >
                  Text on {name}-9 <span className="font-mono text-xs">on-{name} {on}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="jobs" className="mb-12">
        <h2 id="jobs" className="mb-4 text-xl font-bold">Which step does which job</h2>
        <table className="w-full max-w-2xl border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-paper-8">
              <th className="py-2 pr-4">Step</th>
              <th className="py-2 pr-4">Job</th>
              <th className="py-2">paper</th>
            </tr>
          </thead>
          <tbody>
            {STEP_JOBS.map(([step, job]) => (
              <tr key={step} className="border-b border-paper-6">
                <td className="py-2 pr-4 font-semibold">{step}</td>
                <td className="py-2 pr-4">{job}</td>
                <td className="py-2">
                  <span className="inline-block h-4 w-10 rounded border border-paper-6 align-middle" style={{ background: cssVar(`paper-${step}`) }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="pairs">
        <h2 id="pairs" className="mb-1 text-xl font-bold">Promised pairs</h2>
        <p className="mb-4 text-sm text-paper-11">
          {tokens.pairs.length} pairs, every one at or above WCAG AA: 4.5:1 for text, 3:1 for
          boundaries.
        </p>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
          {tokens.pairs.map((p) => {
            const boundary = p.min === 3;
            return (
              <li
                key={`${p.fg}/${p.bg}`}
                className="flex items-center justify-between gap-3 rounded-lg px-3 py-2"
                data-pair={`${p.fg}|${p.bg}|${p.min}`}
                style={{ background: cssVar(p.bg), color: boundary ? cssVar("paper-12") : cssVar(p.fg) }}
              >
                {boundary ? (
                  <span className="inline-flex items-center gap-2 text-sm">
                    <span className="inline-block h-5 w-8 rounded border-2" data-pair-fg style={{ borderColor: cssVar(p.fg) }} />
                    {p.fg} on {p.bg}
                  </span>
                ) : (
                  <span className="text-sm font-medium" data-pair-fg>
                    {p.fg} on {p.bg}
                  </span>
                )}
                <span className="font-mono text-xs">
                  {p.ratio.toFixed(2)} / {p.min}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
