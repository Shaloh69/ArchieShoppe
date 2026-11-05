"use client";

// Reference: design/references/sprites/instruction-art/
// The four pictures at lg and md, each on an equal tile with its label (as the overlay and the locker screens show them).

import { INSTRUCTIONS, InstructionArt, instructionLabel } from "@/components/instruction-art/instruction-art";

export default function InstructionArtHarness() {
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 32 }}>
      <header>
        <p className="type-caption">KIOSK SPRITES</p>
        <h1 className="type-title-1">Instruction art</h1>
      </header>
      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        {INSTRUCTIONS.map((n) => (
          <figure key={n} data-cell={n} style={{ margin: 0, padding: 24, borderRadius: 24, background: "var(--color-paper-1)", border: "1px solid var(--color-paper-6)", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <InstructionArt name={n} />
            <figcaption className="type-body-lg" style={{ textAlign: "center" }}>
              {instructionLabel(n)}
            </figcaption>
          </figure>
        ))}
      </section>
      <section data-cell="md" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        {INSTRUCTIONS.map((n) => (
          <InstructionArt key={n} name={n} size="md" />
        ))}
      </section>
    </main>
  );
}
