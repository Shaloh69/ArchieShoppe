/**
 * `npm run phases` — derive the phase standings from phases/PHASE-*.md.
 *
 * STANDING RULE (user, 2026-09-13): every session and every completed piece of work ends
 * with the real phase standings. See docs/CLAUDE-CODE-PLAYBOOK.md §6 and CLAUDE.md.
 *
 * Why this is a script and not a remembered table: the standings must be RE-DERIVED
 * every time, never recalled. A remembered count is stale the moment a box is ticked.
 * This project has already reported progress that the phase files themselves did not
 * support — "8 of ~24 routes done" was reported from memory while PHASE-2's own checklist
 * still had every route unticked, and six of those eight lacked the saved template
 * screenshot that §2.0 requires before a route counts as done. A derived table catches
 * that; a recalled one repeats it.
 *
 * Ported from EcoCharge's ops/phase-status.sh. The difference: EcoCharge keeps one master
 * checklist, and this repo keeps eight separate phase files, with checkboxes nested inside
 * sub-lists — so indented items are counted too.
 *
 * Markers:
 *   [x]  done AND verified against the phase file's own definition of done
 *   [~]  in progress, or built but not yet meeting that definition
 *   [ ]  not started
 *   [!]  blocked on a person — a decision, a credential, or physical hardware
 */

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const PHASES_DIR = path.resolve(process.cwd(), 'phases');

interface Row {
  phase: string;
  title: string;
  done: number;
  progress: number;
  todo: number;
  blocked: number;
  blockedItems: string[];
}

const MARKER = /^\s*- \[([ x~!])\]\s*(.*)$/;

function parse(file: string): Row {
  const text = readFileSync(path.join(PHASES_DIR, file), 'utf8');
  const lines = text.split(/\r?\n/);

  const heading = lines.find((l) => l.startsWith('# ')) ?? file;
  // Phase ids are usually a plain number ("5"), but an inserted phase can carry a letter
  // suffix ("5B" — phases/PHASE-5B-design-motion-revamp.md, owner-inserted 2026-10-12
  // between Phase 5 and Phase 6). Capturing digits only here used to collapse "5B" into
  // "5", producing two visually-identical "Phase 5" rows — found by actually looking at
  // the rendered table after adding that file, not assumed to work.
  const phase = /PHASE-(\d+[A-Za-z]?)/.exec(file)?.[1] ?? '?';
  // "# PHASE 2 — Per-Page Templates & Implementation" -> "Per-Page Templates & Implementation"
  // "# PHASE 5B — Design & Motion Revamp (owner-directed, 2026-10-12)" -> "Design & Motion Revamp ..."
  const title = heading.replace(/^#\s*PHASE\s*\d+[A-Za-z]?\s*[—–-]\s*/i, '').trim();

  const row: Row = { phase, title, done: 0, progress: 0, todo: 0, blocked: 0, blockedItems: [] };

  for (const line of lines) {
    const m = MARKER.exec(line);
    if (!m) continue;
    switch (m[1]) {
      case 'x':
        row.done++;
        break;
      case '~':
        row.progress++;
        break;
      case ' ':
        row.todo++;
        break;
      case '!':
        row.blocked++;
        // Keep the first line of the item — that is the part a person needs to read.
        row.blockedItems.push(m[2].replace(/\*\*/g, '').slice(0, 140));
        break;
    }
  }
  return row;
}

function main() {
  let files: string[];
  try {
    files = readdirSync(PHASES_DIR)
      .filter((f) => /^PHASE-\d+.*\.md$/.test(f))
      // Sort by the numeric part first, then by any letter suffix, so an inserted phase
      // like "5B" sorts between "5" and "6" rather than colliding with "5" (Number() on
      // just the digit match used to do that — fine until a lettered phase existed).
      .sort((a, b) => {
        const [, aNum, aLetter = ''] = /PHASE-(\d+)([A-Za-z]?)/.exec(a) ?? [, '0', ''];
        const [, bNum, bLetter = ''] = /PHASE-(\d+)([A-Za-z]?)/.exec(b) ?? [, '0', ''];
        return Number(aNum) - Number(bNum) || aLetter.localeCompare(bLetter);
      });
  } catch {
    console.error(`ERROR: ${PHASES_DIR} not found — run from the repo root.`);
    process.exit(1);
  }

  const rows = files.map(parse);
  const today = new Date().toISOString().slice(0, 10);

  console.log(`UniThrift phase standings — derived ${today} from phases/PHASE-*.md\n`);

  const header = ['Phase', 'Done', 'In progress', 'To do', 'Blocked', 'Total'];
  const body = rows.map((r) => [
    `${r.phase} ${r.title}`,
    String(r.done),
    String(r.progress),
    String(r.todo),
    String(r.blocked),
    String(r.done + r.progress + r.todo + r.blocked),
  ]);

  const t = rows.reduce(
    (a, r) => ({
      done: a.done + r.done,
      progress: a.progress + r.progress,
      todo: a.todo + r.todo,
      blocked: a.blocked + r.blocked,
    }),
    { done: 0, progress: 0, todo: 0, blocked: 0 },
  );
  const grand = t.done + t.progress + t.todo + t.blocked;
  const pct = grand ? Math.round((t.done * 100) / grand) : 0;

  const totalRow = [
    'TOTAL',
    String(t.done),
    String(t.progress),
    String(t.todo),
    String(t.blocked),
    `${grand} (${pct}% done)`,
  ];

  // Markdown table: renders in chat and in docs, and stays aligned in a terminal.
  const widths = header.map((h, i) =>
    Math.max(h.length, ...body.map((r) => r[i].length), totalRow[i].length),
  );
  const fmt = (cells: string[]) =>
    '| ' + cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join(' | ') + ' |';

  console.log(fmt(header));
  console.log('|' + widths.map((w, i) => (i === 0 ? '-'.repeat(w + 2) : '-'.repeat(w + 1) + ':')).join('|') + '|');
  body.forEach((r) => console.log(fmt(r)));
  console.log(fmt(totalRow));

  // The bottleneck is the first phase not yet finished — phases run strictly in order
  // (CLAUDE.md §4), so a later phase's progress does not make an earlier one less blocking.
  const current = rows.find((r) => r.progress + r.todo + r.blocked > 0);
  if (current) {
    console.log(`\nCurrent phase: ${current.phase} — ${current.title}`);
  }

  const blockedRows = rows.filter((r) => r.blocked > 0);
  if (blockedRows.length) {
    console.log('\nBLOCKED — these need a person, not more work:');
    for (const r of blockedRows) {
      for (const item of r.blockedItems) console.log(`  [Phase ${r.phase}] ${item}`);
    }
  } else {
    console.log('\nNothing is blocked on a person.');
  }

  console.log(
    '\nKey: [x] done + verified · [~] in progress / not yet meeting its definition of done · ' +
      '[ ] not started · [!] blocked on a decision, credential or hardware',
  );
}

main();
