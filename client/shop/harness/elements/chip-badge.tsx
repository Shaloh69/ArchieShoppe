"use client";

// Reference: design/references/shop/elements/chip-badge/
//
// The shop's filter chips and count badges on their own (Phase 5D): chips at rest, pressed, with
// a count, with an icon and disabled at 0 (M3 ref-01, ref-02); a wrapping row, a sideways row cut
// by its edge and applied filters with a × (ref-03); count badges in each tone, capped at 99+
// (ref-04, shadcn ref-06), after a label (ref-05) and on an icon's corner; each paper. Live cells
// drive the real API: ?live=categories (each category's count and the results it filters to) and
// ?live=saved (the saved-items count); the works spec drives both.
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Chip, ChipGroup, CountBadge, IconCount, RemoveChip } from "@/components/chip/chip";
import type { IconName } from "@/components/icon/map";
import { itemsApi, silentRefresh, wishlistApi, type ApiItem } from "@/lib/api-client";

const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

// The sell form's categories (shop/elements/select), with the icon map's meaning where it has one.
const CATEGORIES: { value: string; icon?: IconName }[] = [
  { value: "Clothing", icon: "clothing" },
  { value: "Accessories", icon: "bags" },
  { value: "Shoes", icon: "shoes" },
  { value: "Tech", icon: "gadgets" },
];

// Frozen counts for the visual set (the live cell reads the real ones).
const FROZEN: Record<string, number> = { Clothing: 4, Accessories: 0, Shoes: 2, Tech: 7 };

const CONDITIONS = [
  { value: "NEW", label: "Brand new" },
  { value: "LIKE_NEW", label: "Like new" },
  { value: "GOOD", label: "Good" },
  { value: "FAIR", label: "Fair" },
];

const SCROLLING = ["Tops", "Jackets", "Uniforms", "Bags", "Sneakers", "Calculators", "Lab gowns"];

// ── live cells ────────────────────────────────────────────────────────────────

function LiveCategories() {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [all, setAll] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [results, setResults] = useState<{ key: string; n: number } | null>(null);
  const chips = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    // One request per category: the API filters by one category at a time and every answer
    // carries its total.
    Promise.all([itemsApi.browse({ limit: "1" }), ...CATEGORIES.map((c) => itemsApi.browse({ category: c.value, limit: "1" }))]).then(([a, ...each]) => {
      setAll(a.total);
      setCounts(Object.fromEntries(CATEGORIES.map((c, i) => [c.value, each[i].total])));
    });
  }, []);

  useEffect(() => {
    const key = chosen ?? "all";
    itemsApi.browse({ ...(chosen ? { category: chosen } : {}), limit: "1" }).then((r) => setResults({ key, n: r.total }));
  }, [chosen]);

  const remove = () => {
    const was = chosen;
    setChosen(null);
    // Focus back on the chip the filter came from, never thrown to the page.
    if (was) chips.current[was]?.focus();
  };

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-categories={counts ? "ready" : "loading"}>
      <ChipGroup label="Category" layout="scroll" data-live="categories">
        <Chip pressed={chosen === null} count={counts ? all : undefined} onClick={() => setChosen(null)} data-live-chip="all">
          All
        </Chip>
        {CATEGORIES.map((c) => {
          const n = counts?.[c.value];
          return (
            <Chip
              key={c.value}
              ref={(el) => {
                chips.current[c.value] = el;
              }}
              icon={c.icon}
              pressed={chosen === c.value}
              count={n}
              // Nothing for sale in it: nothing to filter to, unless it is the filter applied.
              disabled={n === 0 && chosen !== c.value}
              onClick={() => setChosen(chosen === c.value ? null : c.value)}
              data-live-chip={c.value}
            >
              {c.value}
            </Chip>
          );
        })}
      </ChipGroup>
      {chosen && (
        <div className="flex flex-wrap items-center gap-sp-2" data-live-applied={chosen}>
          <span className="type-body-sm text-paper-11">Filtered by</span>
          <RemoveChip label={chosen} onClick={remove} />
        </div>
      )}
      {results && (
        <p className="type-body" aria-live="polite" data-live-results={results.n} data-live-results-key={results.key}>
          {results.n} {results.n === 1 ? "item" : "items"} for sale
        </p>
      )}
    </section>
  );
}

function LiveSaved() {
  const [state, setState] = useState<"signing-in" | "signed-out" | "ready">("signing-in");
  const [rows, setRows] = useState<{ item: ApiItem; saved: boolean }[]>([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    silentRefresh().then(async (ok) => {
      if (!ok) return setState("signed-out");
      const mine = (await wishlistApi.mine()).items;
      setRows(mine.map((item) => ({ item, saved: true })));
      setCount(mine.length);
      setState("ready");
    });
  }, []);

  const toggle = async (id: string, saved: boolean) => {
    if (saved) await wishlistApi.remove(id);
    else await wishlistApi.toggle(id);
    setRows((r) => r.map((x) => (x.item.id === id ? { ...x, saved: !saved } : x)));
    // The count is the API's, not a local guess.
    setCount((await wishlistApi.mine()).items.length);
  };

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-saved={state} data-live-count={count}>
      <p className="type-body flex items-center gap-sp-3">
        <IconCount icon="saved" count={count} srLabel={`${count} saved ${count === 1 ? "item" : "items"}`} data-live="badge" />
        <span>Saved</span>
      </p>
      <ul className="type-body-sm divide-y divide-paper-5">
        {rows.map(({ item, saved }) => (
          <li key={item.id} className="flex items-center justify-between gap-sp-3 py-sp-2" data-live-row={item.id}>
            <span>{item.title}</span>
            <Button size="sm" variant="outline" onClick={() => toggle(item.id, saved)} data-live-toggle={saved ? "remove" : "save"}>
              {saved ? "Remove from saved" : "Save again"}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

function Toggles({ multi = false }: { multi?: boolean }) {
  const [on, setOn] = useState<string[]>(multi ? ["LIKE_NEW", "GOOD"] : []);
  const press = (v: string) => setOn((o) => (o.includes(v) ? o.filter((x) => x !== v) : multi ? [...o, v] : [v]));
  return (
    <ChipGroup label="Condition" data-cell={multi ? "multi" : "single"}>
      {CONDITIONS.map((c) => (
        <Chip key={c.value} pressed={on.includes(c.value)} onClick={() => press(c.value)}>
          {c.label}
        </Chip>
      ))}
    </ChipGroup>
  );
}

export default function ChipBadgeHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);
  const [rest, setRest] = useState(false);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Chips and count badges</h1>
        <p className="type-body text-paper-11">
          A chip narrows what you see; pressed is ink with a check. A count sits after a label or on an
          icon&apos;s corner, in ink, never red.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-2xl">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live === "categories" && <LiveCategories />}
          {live === "saved" && <LiveSaved />}
        </section>
      )}

      <section aria-labelledby="chips" className="mb-sp-8">
        <h2 id="chips" className="type-title-2 mb-sp-4">Chip</h2>
        <div className="surface-raised rounded-card flex flex-wrap items-center gap-sp-3 p-sp-5">
          <Chip pressed={rest} onClick={() => setRest((r) => !r)} data-rest="chip">
            In a locker now
          </Chip>
          <Chip pressed data-cell="pressed">In a locker now</Chip>
          <Chip count={7} data-cell="count">Tech</Chip>
          <Chip pressed count={7} data-rest="chip-pressed">Tech</Chip>
          <Chip icon="shoes" count={2} data-cell="icon">Shoes</Chip>
          <Chip icon="bags" count={0} disabled data-cell="disabled">Accessories</Chip>
        </div>
      </section>

      <section aria-labelledby="rows" className="mb-sp-8">
        <h2 id="rows" className="type-title-2 mb-sp-4">Rows</h2>
        <div className="grid gap-sp-4 md:grid-cols-2">
          <div className="surface-raised rounded-card p-sp-5">
            <ChipGroup label="Category" data-cell="wrap">
              <Chip pressed count={13}>All</Chip>
              {CATEGORIES.map((c) => (
                <Chip key={c.value} icon={c.icon} count={FROZEN[c.value]} disabled={FROZEN[c.value] === 0}>
                  {c.value}
                </Chip>
              ))}
            </ChipGroup>
          </div>
          <div className="surface-raised rounded-card p-sp-5">
            <Toggles multi />
          </div>
          <div className="surface-raised rounded-card max-w-[22rem] overflow-hidden p-sp-5" data-cell="scroll-box">
            <ChipGroup label="Popular this week" layout="scroll" data-cell="scroll">
              {SCROLLING.map((s, i) => (
                <Chip key={s} pressed={i === 1}>
                  {s}
                </Chip>
              ))}
            </ChipGroup>
          </div>
          <div className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5">
            <p className="type-body-sm font-semibold">Applied filters</p>
            <div className="flex flex-wrap items-center gap-sp-2" data-cell="applied">
              <RemoveChip label="Shoes" data-rest="remove" />
              <RemoveChip label="Like new" />
            </div>
            <p className="type-body-sm text-paper-11">2 items for sale</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="badges" className="mb-sp-8">
        <h2 id="badges" className="type-title-2 mb-sp-4">Count badge</h2>
        <div className="surface-raised rounded-card flex flex-col gap-sp-5 p-sp-5">
          {(["ink", "tag", "outline"] as const).map((tone) => (
            <div key={tone} className="flex flex-wrap items-center gap-sp-3" data-cell={`tone-${tone}`}>
              <span className="type-caption w-16 text-paper-11">{tone}</span>
              {[1, 8, 12, 99, 120].map((n) => (
                <CountBadge key={n} count={n} tone={tone} data-badge={`${tone}-${n}`} />
              ))}
              <CountBadge count={0} tone={tone} data-badge={`${tone}-0`} />
              <CountBadge count={0} tone={tone} showZero data-badge={`${tone}-zero`} />
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-sp-6" data-cell="after-label">
            <span className="type-body inline-flex items-center gap-sp-2">
              Saved <CountBadge count={3} srLabel="3 saved items" />
            </span>
            <span className="type-body inline-flex items-center gap-sp-2">
              New in Tech <CountBadge count={5} tone="tag" srLabel="5 new" />
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="papers" className="mb-sp-8">
        <h2 id="papers" className="type-title-2 mb-sp-4">On every paper</h2>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-col gap-sp-4 border border-paper-5 p-sp-4`} data-paper={paper} style={{ ["--badge-ring" as string]: `var(--color-${paper})` }}>
              <span className="type-caption text-paper-11">{paper}</span>
              <div className="flex flex-wrap gap-sp-2">
                <Chip count={4}>Clothing</Chip>
                <Chip pressed count={2}>Shoes</Chip>
              </div>
              <div className="flex items-center gap-sp-6 pt-sp-2">
                <IconCount icon="saved" count={3} srLabel="3 saved items" />
                <IconCount icon="notifications" count={120} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
