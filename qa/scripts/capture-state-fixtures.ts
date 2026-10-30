/**
 * `npm run fixtures -- <app>/<kind>/<item>`
 *
 * Phase 5D §5D.1: freezes the API responses a data-driven item renders, one file per state,
 * so its loading, empty, error and populated baselines are deterministic (CLAUDE.md §1.2).
 * Reads gate.json "fixtures" (qa/scripts/_item.ts) and writes, per entry:
 *
 *   qa/fixtures/visual/redesign/<app>/<kind>-<item>/<name>.populated.json   the real response
 *   qa/fixtures/visual/redesign/<app>/<kind>-<item>/<name>.empty.json       the same shape, every
 *                                                                           list emptied, totals 0
 *
 * Loading (held forever) and error (a 500) need no file: withState() makes them.
 * From the local dev DB only (CLAUDE.md §2). Locker codes are blanked, as in
 * capture-visual-fixtures.ts. Re-running is a deliberate act: then re-baseline and read.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ACCOUNTS } from './_capture';
import { parseItem, readGate, REPO } from './_item';

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

const COUNT_KEYS = /^(total|count|totalCount|totalItems|totalPages|unread|unreadCount)$/;

/** Same shape, nothing in it: arrays emptied, count-like numbers zeroed, recursively. */
export function emptied(value: unknown, key = ''): unknown {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, emptied(v, k)]));
  }
  if (typeof value === 'number' && COUNT_KEYS.test(key)) return key === 'totalPages' ? 1 : 0;
  return value;
}

const blankCodes = (k: string, v: unknown) => ((k === 'sellerCode' || k === 'personalCode') && typeof v === 'string' ? 'XXXXXX' : v);

async function token(who: string) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ACCOUNTS[who]),
  });
  if (!res.ok) throw new Error(`login as ${who} -> ${res.status}`);
  return (await res.json()).accessToken as string;
}

async function main() {
  const item = parseItem(process.argv[2]);
  const gate = readGate(item);
  if (!gate.fixtures?.length) throw new Error(`gate.json for ${item.id} lists no "fixtures"`);
  const out = path.join(REPO, 'qa', 'fixtures', 'visual', 'redesign', item.app, `${item.kind}-${item.name}`);
  mkdirSync(out, { recursive: true });

  const tokens = new Map<string, string>();
  for (const f of gate.fixtures) {
    const headers: Record<string, string> = {};
    if (f.login) {
      if (!tokens.has(f.login)) tokens.set(f.login, await token(f.login));
      headers.Authorization = `Bearer ${tokens.get(f.login)}`;
    }
    const res = await fetch(`${API_URL}${f.api}`, { headers });
    if (!res.ok) throw new Error(`${f.api} -> ${res.status}`);
    const body = await res.json();
    for (const [state, data] of [['populated', body], ['empty', emptied(body)]] as const) {
      const file = path.join(out, `${f.name}.${state}.json`);
      writeFileSync(file, JSON.stringify(data, blankCodes, 2) + '\n');
      console.log(`wrote ${path.relative(REPO, file)}`);
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
