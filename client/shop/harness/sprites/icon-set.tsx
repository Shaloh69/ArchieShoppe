"use client";

// Reference: design/references/sprites/icon-set/
//
// Harness for the whole icon set. Frames: the catalogue by domain in regular; the Shop and Money groups
// in duotone at xl (ref-01's sheet) and in fill; a search with no match. Live: ?live=icons has the search
// field, a weight switch and a copy button per meaning (a toast says it was copied).

import { useEffect, useState } from "react";

import { Icon, type IconWeight } from "@/components/icon/icon";
import { ALL_ICONS, ICON_GROUPS, searchIcons, type AnyIconName, type IconGroup } from "@/components/icon/set";
import { StateBlock } from "@/components/state-block/state-block";
import { SegmentedControl } from "@/components/tabs/tabs";
import { SearchField } from "@/components/text-field/text-field";
import { showToast, Toaster } from "@/components/toast/toast";

type View = "regular" | "bold" | "fill" | "duotone";

function Cell({ name, use, view, onCopy }: { name: AnyIconName; use: string; view: View; onCopy?: (n: AnyIconName) => void }) {
  const size = view === "duotone" ? "xl" : "md";
  const weight: IconWeight | undefined = view === "fill" ? "fill" : view;
  const body = (
    <>
      <Icon name={name} size={size} weight={weight} className="text-paper-12" />
      <span className="type-body-sm font-semibold text-paper-12">{name}</span>
      <span className="type-caption text-paper-11">{use}</span>
    </>
  );
  return (
    <li data-icon-cell={name}>
      {onCopy ? (
        <button
          type="button"
          className="rounded-card flex h-full w-full flex-col items-center gap-sp-2 p-sp-3 text-center hover:bg-paper-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper-12"
          onClick={() => onCopy(name)}
          aria-label={`Copy ${name}`}
          data-copy={name}
        >
          {body}
        </button>
      ) : (
        <div className="flex flex-col items-center gap-sp-2 p-sp-3 text-center">{body}</div>
      )}
    </li>
  );
}

function Catalogue({ groups, view, onCopy, id }: { groups: IconGroup[]; view: View; onCopy?: (n: AnyIconName) => void; id: string }) {
  return (
    <div className="flex flex-col gap-sp-6" data-catalogue={id} data-view={view}>
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`${id}-${g.id}`} data-group={g.id}>
          <h3 id={`${id}-${g.id}`} className="type-title-3 mb-sp-3">
            {g.title} <span className="type-body-sm text-paper-11">{g.icons.length}</span>
          </h3>
          <ul className={`grid gap-sp-2 ${view === "duotone" ? "grid-cols-2 md:grid-cols-4 xl:grid-cols-5" : "grid-cols-3 md:grid-cols-5 xl:grid-cols-8"}`}>
            {g.icons.map((i) => (
              <Cell key={i.name} name={i.name} use={i.use} view={view} onCopy={onCopy} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const total = (groups: IconGroup[]) => groups.reduce((n, g) => n + g.icons.length, 0);

function LiveIcons() {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("regular");
  const groups = searchIcons(query);
  const count = total(groups);
  const copy = async (name: AnyIconName) => {
    const text = `<Icon name="${name}" />`;
    try {
      await navigator.clipboard.writeText(text);
      showToast({ tone: "success", title: "Copied", detail: text });
    } catch {
      showToast({ tone: "error", title: "Could not copy", detail: "Your browser blocked the clipboard." });
    }
  };
  return (
    <div data-live-icons="" className="flex flex-col gap-sp-5">
      <div className="flex flex-col gap-sp-4 md:flex-row md:items-end">
        <SearchField label="Find an icon" value={query} onChange={(e) => setQuery(e.target.value)} className="md:w-80" data-icon-search="" />
        <SegmentedControl
          legend="Weight"
          name="icon-weight"
          value={view}
          onChange={(v) => setView(v as View)}
          options={[
            { value: "regular", label: "Regular" },
            { value: "bold", label: "Bold" },
            { value: "fill", label: "Fill" },
            { value: "duotone", label: "Duotone" },
          ]}
          data-weight-switch=""
        />
      </div>
      <p className="type-body-sm text-paper-11" aria-live="polite" data-icon-count={count}>
        {query ? `${count} of ${Object.keys(ALL_ICONS).length} meanings match` : `${count} meanings`}
      </p>
      {count ? (
        <Catalogue groups={groups} view={view} onCopy={copy} id="live" />
      ) : (
        <StateBlock variant="filtered" action={{ label: "Clear", onClick: () => setQuery("") }} data-icon-empty="" />
      )}
      <Toaster />
    </div>
  );
}

export default function IconSetHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);
  const commerce = ICON_GROUPS.filter((g) => g.id === "shop" || g.id === "money");

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop sprites</p>
        <h1 className="type-title-1 mb-sp-3">The icon set</h1>
        <p className="type-body text-paper-11">
          Every meaning the system draws, {Object.keys(ALL_ICONS).length} in all, one glyph each. Pages ask for a meaning, never a glyph.
        </p>
      </header>

      {live === undefined ? null : live === "icons" ? (
        <section aria-labelledby="live">
          <h2 id="live" className="sr-only">Live: search and copy</h2>
          <LiveIcons />
        </section>
      ) : (
        <div className="flex flex-col gap-sp-9">
          <section aria-labelledby="all" data-frame="catalogue">
            <h2 id="all" className="type-title-2 mb-sp-5">By domain, regular</h2>
            <Catalogue groups={ICON_GROUPS} view="regular" id="all" />
          </section>
          <section aria-labelledby="duo" data-frame="duotone">
            <h2 id="duo" className="type-title-2 mb-sp-5">Shop and money, duotone at xl</h2>
            <Catalogue groups={commerce} view="duotone" id="duo" />
          </section>
          <section aria-labelledby="fill" data-frame="fill">
            <h2 id="fill" className="type-title-2 mb-sp-5">Shop and money, fill (selected)</h2>
            <Catalogue groups={commerce} view="fill" id="fill" />
          </section>
          <section aria-labelledby="none" data-frame="no-match">
            <h2 id="none" className="type-title-2 mb-sp-5">A search with no match</h2>
            <StateBlock variant="filtered" action={{ label: "Clear", onClick: () => {} }} />
          </section>
        </div>
      )}
    </main>
  );
}
