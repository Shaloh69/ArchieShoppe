"use client";

// Reference: design/references/sprites/attract-art/
// The welcome screen's scene at its real size inside the kiosk's content width.

import { AttractArt } from "@/components/attract-art/attract-art";

export default function AttractArtHarness() {
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 32, alignItems: "center" }}>
      <header style={{ alignSelf: "stretch" }}>
        <p className="type-caption">KIOSK SPRITES</p>
        <h1 className="type-title-1">Attract art</h1>
      </header>
      <AttractArt />
    </main>
  );
}
