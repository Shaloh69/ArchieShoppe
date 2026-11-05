"use client";

// Reference: design/references/motion/press-feedback/
//
// Harness for press feedback across the system: the gated pressable controls side by side (button, chip, checkbox,
// switch, segmented control, the card heart's icon button), each live, so their hover, press and keyboard focus can be
// measured as one system. Built from the gated items' own feedback; nothing here restyles them.

import { useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Chip } from "@/components/chip/chip";
import { Checkbox, Switch } from "@/components/choice/choice";
import { IconButton } from "@/components/icon/icon";
import { SegmentedControl } from "@/components/tabs/tabs";

function Cell({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="surface-raised flex min-h-28 flex-col items-start justify-between gap-sp-3 rounded-card p-sp-4" data-press={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

export default function PressFeedbackHarness() {
  const [chip, setChip] = useState(false);
  const [seg, setSeg] = useState("tiles");
  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">Hover, press, focus</h1>
        <p className="type-body text-paper-11">One feedback system: the same short timing, a visible change on hover and on press, a ring only for the keyboard.</p>
      </header>
      <div className="grid grid-cols-1 gap-sp-4 sm:grid-cols-2 xl:grid-cols-4">
        <Cell id="button-primary" label="Button, primary">
          <Button data-press-target="">Buy now</Button>
        </Cell>
        <Cell id="button-outline" label="Button, outline">
          <Button variant="outline" data-press-target="">
            Top up
          </Button>
        </Cell>
        <Cell id="chip" label="Filter chip">
          <Chip pressed={chip} onClick={() => setChip((v) => !v)} data-press-target="">
            Books
          </Chip>
        </Cell>
        <Cell id="icon-button" label="Icon button (the card heart)">
          <IconButton name="saved" label="Save item" data-press-target="" />
        </Cell>
        <Cell id="checkbox" label="Checkbox">
          <Checkbox label="Like new only" data-press-target="" />
        </Cell>
        <Cell id="switch" label="Switch">
          <Switch label="Show sold items" data-press-target="" />
        </Cell>
        <Cell id="segmented" label="Segmented control">
          <SegmentedControl
            legend="Layout"
            legendHidden
            name="press-layout"
            value={seg}
            onChange={setSeg}
            options={[
              { value: "tiles", label: "Tiles" },
              { value: "rows", label: "Rows" },
            ]}
          />
        </Cell>
      </div>
    </main>
  );
}
