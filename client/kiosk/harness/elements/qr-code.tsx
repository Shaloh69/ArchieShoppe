"use client";

// Reference: design/references/elements/qr-code/
// Every state of the kiosk QR block; the "configured" cell uses the kiosk's own NEXT_PUBLIC_SHOP_URL (what /welcome shows).

import type { ReactNode } from "react";

import { QrBlock } from "@/components/qr-code/qr-code";

const CONFIGURED = process.env.NEXT_PUBLIC_SHOP_URL ?? null;

function Cell({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <section data-cell={name} style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "flex-start" }}>
      <p className="type-caption" style={{ color: "var(--color-paper-11)" }}>{label}</p>
      {children}
    </section>
  );
}

export default function QrHarness() {
  return (
    <main data-harness-ready="" style={{ display: "flex", flexDirection: "column", gap: 56, padding: 48, background: "var(--color-paper-2)", minHeight: "100vh" }}>
      <header>
        <p className="type-caption">KIOSK ELEMENTS</p>
        <h1 className="type-title-1">QR block</h1>
      </header>
      <Cell name="active" label="active: what it opens, the short URL under it">
        <QrBlock value="http://localhost:3000/" label="Open the shop on your phone" />
      </Cell>
      <Cell name="active-md" label="active, md: a second code on the same screen">
        <QrBlock value="http://localhost:3000/auth/register" label="Make an account" size="md" />
      </Cell>
      <Cell name="loading" label="loading: the code is being made">
        <QrBlock value="http://localhost:3000/" label="Open the shop on your phone" forceLoading />
      </Cell>
      <Cell name="unavailable" label="unavailable: no shop address configured, no code drawn">
        <QrBlock value={null} label="Open the shop on your phone" />
      </Cell>
      <Cell name="configured" label="configured: the kiosk's NEXT_PUBLIC_SHOP_URL">
        <QrBlock value={CONFIGURED} label="Open the shop on your phone" size="md" />
      </Cell>
    </main>
  );
}
