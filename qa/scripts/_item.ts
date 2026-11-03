/**
 * Phase 5D §5D.1: one place that knows how a redesign item is laid out on disk.
 *
 * An item is `<app>/<kind>/<item>` (`shop/theming/palette`, `admin/pages/users`). Its folder
 * is design/references/<app>/<kind>/<item>/ (design/references/README.md), and its gate
 * files follow from the name, so no script has to be told where anything is:
 *
 *   design/references/<app>/<kind>/<item>/gate.json        what to capture (below)
 *   qa/tests/visual/redesign/<app>/<kind>-<item>.visual.spec.ts
 *   qa/tests/works/<app>/<kind>-<item>.works.spec.ts
 *
 * gate.json is written when the item is built, not before:
 *   { "target": "/harness/theming/palette",   path on the item's own app to capture
 *     "login": "buyer",                         optional: sign in first (seeded accounts)
 *     "existingRoute": "/browse",               existing pages only: today's route, for before-*.png
 *     "waitFor": "[data-harness-ready]",        optional: selector to wait for before capture
 *     "compareAt": { "ref-01": "390x844" },     optional: the viewport a reference is set beside
 *                                               (default the widest; a phone-only part, such as
 *                                               the shop's bottom bar, beside the phone capture)
 *     "fixtures": [                             data-driven pages: frozen API responses per state
 *       { "name": "items", "api": "/api/items?limit=24", "login": "buyer" } ] }
 *
 * `npm run fixtures -- <item>` freezes each one from the local API into
 * qa/fixtures/visual/redesign/<app>/<kind>-<item>/<name>.populated.json and .empty.json;
 * the visual spec serves them with withState() (qa/tests/visual/redesign/_redesign.ts).
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const REPO = path.resolve(__dirname, '..', '..');

export const APPS = ['shop', 'admin', 'kiosk'] as const;
export type App = (typeof APPS)[number];

export const KINDS = ['theming', 'elements', 'components', 'sprites', 'loading', 'motion', 'pages'] as const;
export type Kind = (typeof KINDS)[number];

export const APP_URLS: Record<App, string> = {
  shop: process.env.SHOP_URL ?? 'http://localhost:3000',
  admin: process.env.ADMIN_URL ?? 'http://localhost:3002',
  kiosk: process.env.KIOSK_URL ?? 'http://localhost:3003',
};

/** The viewports each app ships at (CLAUDE.md §1.2). Same list as playwright.config.ts. */
export const VIEWPORTS: Record<App, { width: number; height: number }[]> = {
  shop: [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ],
  admin: [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ],
  kiosk: [{ width: 1080, height: 1920 }],
};

export const vpName = (v: { width: number; height: number }) => `${v.width}x${v.height}`;

export interface ItemGate {
  target: string;
  login?: 'buyer' | 'seller' | 'history' | 'admin';
  existingRoute?: string;
  waitFor?: string;
  /**
   * Owner ruling 2026-11-04 (one overall template): ids of already-gated items this one is built
   * from (`shop/components/modal`). With this set, the item needs no reference images of its own;
   * the gate checks instead that each named item passed and that "What we take" names each one.
   */
  reuses?: string[];
  /** Reference file prefix ("ref-01") -> viewport name ("390x844") its side-by-side uses. */
  compareAt?: Record<string, string>;
  fixtures?: { name: string; api: string; login?: 'buyer' | 'seller' | 'history' | 'admin' }[];
}

export interface Item {
  app: App;
  kind: Kind;
  name: string;
  /** `shop/theming/palette` */
  id: string;
  dir: string;
  reviewDir: string;
  notesPath: string;
  gatePath: string;
  visualSpec: string;
  worksSpec: string;
  /** Rows marked NEW in INDEX.md have no "before": every other page does. */
  isExistingPage: boolean;
}

export function parseItem(raw: string | undefined): Item {
  if (!raw) throw new Error('give the item as <app>/<kind>/<item>, e.g. shop/theming/palette');
  const parts = raw.replace(/\\/g, '/').replace(/^design\/references\//, '').replace(/\/$/, '').split('/');
  if (parts.length !== 3) throw new Error(`"${raw}" is not <app>/<kind>/<item>`);
  const [app, kind, name] = parts as [App, Kind, string];
  if (!APPS.includes(app)) throw new Error(`unknown app "${app}" (${APPS.join(', ')})`);
  if (!KINDS.includes(kind)) throw new Error(`unknown kind "${kind}" (${KINDS.join(', ')})`);

  const dir = path.join(REPO, 'design', 'references', app, kind, name);
  if (!existsSync(dir)) throw new Error(`no folder ${path.relative(REPO, dir)}: is the item in INDEX.md?`);

  const id = `${app}/${kind}/${name}`;
  return {
    app,
    kind,
    name,
    id,
    dir,
    reviewDir: path.join(dir, 'review'),
    notesPath: path.join(dir, 'NOTES.md'),
    gatePath: path.join(dir, 'gate.json'),
    visualSpec: path.join(REPO, 'qa', 'tests', 'visual', 'redesign', app, `${kind}-${name}.visual.spec.ts`),
    worksSpec: path.join(REPO, 'qa', 'tests', 'works', app, `${kind}-${name}.works.spec.ts`),
    isExistingPage: kind === 'pages' && !isNewInIndex(id),
  };
}

/** INDEX.md marks pages the system does not have yet with **NEW** in the row. */
function isNewInIndex(id: string): boolean {
  const index = readFileSync(path.join(REPO, 'design', 'references', 'INDEX.md'), 'utf8');
  const folder = `\`${id}/\``;
  const row = index.split('\n').find((l) => l.includes(folder));
  return !!row && /\bNEW\b/.test(row);
}

export function readGate(item: Item): ItemGate {
  if (!existsSync(item.gatePath)) {
    throw new Error(`${path.relative(REPO, item.gatePath)} is missing: write it when the item is built (see qa/scripts/_item.ts)`);
  }
  const gate = JSON.parse(readFileSync(item.gatePath, 'utf8')) as ItemGate;
  if (!gate.target?.startsWith('/')) throw new Error(`gate.json "target" must be a path on the ${item.app} app`);
  return gate;
}

/** ref-01-<source>.png|jpg|webp|gif|mp4, or a ref-03-<source>/ frame-strip folder. */
export function listRefs(item: Item): string[] {
  return readdirSync(item.dir)
    .filter((f) => /^ref-\d{2}-/.test(f))
    .sort();
}

export const IMAGE_EXT = /\.(png|jpe?g|webp|gif)$/i;
