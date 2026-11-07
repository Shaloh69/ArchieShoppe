# CLAUDE-CODE-PLAYBOOK.md — Practices, Gates, and Prompt Templates

Adopted 2026-09-13 at the owner's request, from the playbook built up on the sibling
**EcoCharge** project (`docs/planning/15-claude-code-playbook.md` there), which was itself
adapted from EngiRent's and from Anthropic's Claude Code guidance
(`code.claude.com/docs/en/best-practices`).

**Adapted, not copied.** EcoCharge's playbook rests on one principle: every rule is grounded
in something that actually happened in *that* repo, because a rule justified by "this bit us
on `<date>`" is one you can judge the edges of, and a rule stated as pure policy isn't.
Copying its incidents here would break that. Every point below cites something that
happened **in this repo**.

`CLAUDE.md` is still the rulebook and wins on any conflict. This file is the working
practice underneath it. The sharpest points are restated every turn by
`.claude/hooks/unithrift-gates.sh`, so they don't erode as context fills.

---

## 1. The loop: Explore → Plan → Implement → Verify

**Explore.** Read the actual code before acting on a doc's description of it. `Analyzation.md`
§5 documented 28 endpoints that do not exist, and `ADMIN-METRICS.md` §1 said four report
endpoints already existed and must not be rebuilt — none of the four existed. Both were
caught only by reading `server/src/routes/*.ts` directly.

**Plan.** For anything touching more than one file or surface (API + client + design system),
state the plan before editing (`CLAUDE.md` §8).

**Implement.** Small, verifiable commits — one logical change each, message says what + why.

**Verify.** Open the thing. Screenshot it (`npm run screenshot`), curl it, measure it. This
repo has had many results that were clean by every automated signal and wrong on screen:
revenue rendering as **−₱6,420**, every status chip in all three apps illegible (white text
on a pale tint, ~1.2:1), a strikethrough price advertising a markup as a discount, and three
"how it works" cards invisible on phones. **Typecheck clean and tests green is necessary and
nowhere near sufficient.**

**Run `npm run test:visual` after finishing any page-level change** (Phase 5 §5.4), and
treat a failing diff as unfinished work, not something to explain away — a baseline it
disagrees with is the regression suite doing its job. Real gap this requirement itself
caught while Phase 5 built it: `qa/scripts/screenshot.ts` sent an `x-qa-mode: 1` HTTP
header to try to freeze the animated background, but `NEXT_PUBLIC_QA_MODE` is a
build/boot-time env var (`client/*/lib/qa-mode.ts` reads `process.env` directly) — nothing
in any of the three apps ever reads an incoming request header, so the header silently did
nothing on any server not already started with the env var set. Caught by measuring (a
console probe of `document.documentElement`), not by reading the code and assuming the
header would obviously work.

---

## 2. Verify the output, not the status — this project's sharpest lesson

**A success message, a green test, or a clean typecheck is not proof.** In this repo alone:

- **A Python edit printed "moved into @layer base" and changed nothing.** The file was
  re-read and still held the old rule. The success line was the script's own `print`, not
  evidence the write happened.
- **A port scan declared 3000, 3001 and 8000 free on the shared server.** They belong to
  EngiRent, whose stack happened to be down that day. A scan says who is *running*, not who
  *owns* the port — and the wrong claim sat in the Phase 0 report for two weeks.
- **Three nav items typechecked and were absent from the DOM.** Turbopack served a stale
  module graph for an edited config file until the dev server restarted.
- **"8 of ~24 routes done" was reported from memory** while `PHASE-2`'s own checklist had
  every route unticked, and six of the eight lacked the saved template §2.0 requires. The
  first derived phase report caught it in one run.

**The gate:** before trusting a result, name the specific line or observation that would
distinguish success from failure, then go read for *that*. Concretely here:

- A file edit is verified by **re-reading the file**, not by the script's own output.
- A page is verified by a **screenshot you actually look at**, not by HTTP 200.
- A layout bug is verified by **`npm run find-overflow`** or a computed-style probe, not by
  reasoning about CSS.
- A metric is verified by **reading the JSON**, not by the endpoint returning 200 — the
  status codes were fine on every one of the ten report endpoints when a median was leaking
  `158.31666666666666` and hold timing was reading `0`.
- A port on `desktop-gklhcri` is verified free by **checking all three projects**, not by
  what is listening right now.

---

## 3. Measure, don't guess

**Added after the same mistake three times in one phase.** Each time, the guessing loop cost
more than the measurement would have:

| Bug | Wrong guesses | What measuring found, in one step |
|---|---|---|
| Admin tables ran off the page | `min-w-0` on the wrapper, then on grid children | `find-overflow`: HeroUI applies `classNames.base` to its **own** wrapper, so `min-w-[620px]` won |
| Active nav item rendered as a blank pill | `zIndex: -1`, explicit `z-0/z-10`, replacing the overlay | computed style: `color` **equalled** `background` — an unlayered `a {}` rule beat every Tailwind utility |
| Chart palette "looked fine" | eyeballing | the dataviz checker: the starting sage `#5c7a4b` vs teal `#5a7a8c` at ΔE 9.8, below the normal-vision floor of 15 |

**The rule:** after **one** failed guess at a visual or layout bug, stop and measure. Tools
that exist for exactly this:

- `npm run find-overflow -- <url> [--login=admin]` — every element past the viewport edge
- `npm run screenshot -- <url> [--login=admin] [--kiosk]` — look at it
- a throwaway Playwright probe of `getComputedStyle` — delete it after
- `python packages/design-system/build-palette.py` — the WCAG gate; refuses to emit on failure

---

## 4. Context management

This project spans backend, three front-ends, a design system, hardware and a shared host —
it will not fit one context window.

- **Starting a session:** read `CLAUDE.md` → `docs/PROGRESS.md` → the current phase file →
  run `npm run phases`. Resume from PROGRESS.md's "Next concrete step" (`CLAUDE.md` §6).
- **Before ending or clearing:** update `docs/PROGRESS.md` and **tick the phase file's own
  checkboxes**. PROGRESS.md alone is not enough — the derived report reads the phase files,
  and a status that lives only in prose is how "8 routes" got reported against zero ticks.
- **After a session restart, re-derive the environment.** Every background dev server dies
  with the session, and Docker Desktop does not auto-start. Check ports and the database
  before assuming anything is running; never quote "the API is up" across a gap.
- **Self-diagnose:** if you are re-deriving something already settled this session, or
  reaching for "it's probably fine", say so and go verify instead of pushing through.

---

## 5. Task handling

**Subagents** only for genuinely parallel *read-only* work. Never parallel writes.

**The repo and the live system win over the docs** (`CLAUDE.md` §8). Flag the conflict, fix
the doc, proceed. Real examples: three deployed apps where every phase file assumed one;
no `prisma/migrations/` where Phase 0 said to run `migrate deploy`; HyperUI URLs in
`TEMPLATE-LINKS.md` that all 404'd; `confidence`, not `overall_score`, as the classification
score key.

**Don't overstate what the system did — especially to buyers.** The item page's trust badge
says *"Photographed on drop-off"*, not "Verified" or "Authenticated": at placement the CV
pipeline records a fingerprint and scores nothing. On a marketplace whose pitch is trusting a
stranger's listing, overstating that is the worst thing to get wrong. Same family: never show
a fee-inclusive price struck through as though it were a discount, and read the platform fee
from the API rather than typing it into a page (it is 8%, not the documented 10%).

**Additive, read-only, and documented — or not at all.** `CLAUDE.md` §2 rules out changing
API contracts. When a page genuinely needs data the API lacks, add a single read-only field
to an existing response, derived from existing data, and say so in a comment at the change
(`verifiedOnPlacement` in `itemService.ts` is the pattern).

**Ask only when the answer changes hours of work or is irreversible** (`CLAUDE.md` §7). This
project stopped exactly once for architecture — which of the four client apps to redesign —
and correctly, since ~24 routes of rebuild depended on it.

**Shared host care.** `desktop-gklhcri` runs EngiRent and EcoCharge too. UniThrift owns
**31000–31004** and nothing else. See `phases/PHASE-6-infrastructure-selfhost.md` §6.1b.

---

## 6. Report the phase standings — standing rule

**Added 2026-09-13 on direct owner instruction:** *"add this rule that to check the phases
and return a phase report every time to this project."* **Reaffirmed 2026-09-25:** *"Add to
the RULES that you will ALWAYS FOLLOW to show a Phase Report with percentage In Table Form."*

**The rule.** Every session, and every completed piece of work inside a session, ends with
the real phase standings, **pasted as the table `npm run phases` renders — every phase its
own row, the TOTAL row's overall percentage included** — not a prose summary of what was
touched and not a paraphrase of the table's contents.

**Derive it, never recall it.** Run:

```bash
npm run phases
```

`qa/scripts/phase-status.ts` reads `phases/PHASE-*.md` and counts `[x]` / `[~]` / `[ ]` /
`[!]` per phase, including checkboxes nested in sub-lists. It exists so this rule cannot
decay into a remembered table. A recalled count is stale the moment a box is ticked, and
this project has already reported progress its own phase files did not support.

**And then hand off a continuation prompt — standing rule, added 2026-09-25 on direct owner
instruction:** *"always end a prompt for the continuation in every session."* Right after the
table, give one short, ready-to-paste prompt for the next session's first message. It points
at `CLAUDE.md` → `docs/PROGRESS.md` → the current phase file (exactly `CLAUDE.md` §6's own
protocol), names the real next concrete step from `docs/PROGRESS.md` — not a bare "continue"
— and restates that only `CLAUDE.md` §7's five conditions pause for a person. `docs/PROGRESS.md`
being accurate is necessary but not sufficient on its own; a session that opens cold still
needs to be told to go read it, which is what this prompt is for.

**Markers — use all four honestly:**

| Marker | Means | Example from this repo |
|---|---|---|
| `[x]` | done **and** meets the phase file's own definition of done | `/browse`: rebuilt, real data, saved template reference |
| `[~]` | in progress, or built but not yet meeting that definition | `/lockers`: rebuilt and working, but no saved template, so §2.0 is unmet |
| `[ ]` | not started | |
| `[!]` | blocked on a **person** — a decision, a credential, or hardware | kiosk PC has no SSH server; no PayMongo webhook API key |

A route that works is not `[x]` if its phase file says done also means a saved template.
Mark it `[~]` and say what is missing.

**What to emphasise when reporting:**

- **Blocked is the headline, not done.** Blocked items need a person, so they are the only
  rows the owner can act on directly. A phase at 90% with three blocked items is in worse
  shape than one at 60% with none.
- **Name the current phase.** Phases run strictly in order (`CLAUDE.md` §4), so a later
  phase's progress does not make an earlier one less blocking.
- **Explain movement that could be misread.** A to-do count that rises usually means work
  was newly specified, not that something broke — say which. A done count that *falls* means
  markers were corrected against reality; say that too.

**Keep it short.** The table plus two or three sentences. It runs every time, so it has to
stay cheap enough to never feel skippable.

---

## 7. Prompt templates for this project's recurring session shapes

### Resuming a session
```
Read CLAUDE.md, docs/PROGRESS.md, and the current phase file. Run `npm run phases`.
Re-derive the dev environment (Docker, local MySQL on 3309, API on 3001, apps on
3000/3002/3003) rather than assuming anything survived. Tell me the current phase, what
changed since the last session, and the next concrete step before doing anything else.
```

### Redesigning an item (Phase 5D, CLAUDE.md §1.1/§1.2)
```
Item: <app>/<kind>/<name> (the next un-gated row in design/references/INDEX.md). Before writing UI:
1. Save at least two references to design/references/<app>/<kind>/<name>/, each ONE design at
   full resolution (never a search or gallery page), and fill in its NOTES.md.
2. Build it, citing the folder in a comment. A missing endpoint is built and API-tested first.
3. Run the gate: functional specs proving it works, side-by-sides in review/, every viewport and state, maxDiffPixelRatio
   <= 0.005 on frozen data, 3 clean runs, reduced motion, full suite, typecheck, build.
Only then tick INDEX.md and start the next item.
```

### A visual or layout bug
```
One guess is allowed. If it does not fix it, stop guessing: run find-overflow or probe
getComputedStyle, and report the measured value that identifies the cause before changing
anything else.
```

### When something looks wrong in the docs
```
Show the specific claim and what the repo or live system actually shows. Say which is right
and why, then fix the doc. Don't work around the conflict silently.
```

### End-of-work handoff
```
Update docs/PROGRESS.md, tick the phase file's checkboxes honestly ([~] where the
definition of done is not met), run `npm run phases`, and report the table. Then answer:
"Which parts did you verify by reading real output, and what are you still unsure about?"
```

---

## 8. Hard rules — full statement

`CLAUDE.md` holds the auto-loaded summary. In full, each with what it traces to:

1. **Repo and live system over docs.** 28 documented endpoints that don't exist; phase files
   written against a `client/web` app that nothing deploys.
2. **Verify the output, not the status** (§2) — a success line from an edit that didn't
   happen; a port scan taken during another project's outage.
3. **Measure after one failed guess** (§3) — three rounds on overflow, three on a blank nav
   item, before measuring found each in one step.
4. **Phase standings every time, derived** (§6).
5. **Security findings fixed immediately and reported** — `/ws/admin` let any logged-in buyer
   send `UNLOCK_SLOT` to a physical locker; two timing-unsafe secret comparisons.
6. **Never overstate to buyers** — trust-badge wording, fee display, hardcoded fee.
7. **Additive read-only API fields only, documented at the change** — `CLAUDE.md` §2.
8. **Shared host: UniThrift owns 31000–31009 only**; a quiet port is not a free port.
9. **Tailwind 4 traps:** `@theme` tree-shakes unreferenced tokens (use `@theme static`); an
   unlayered base rule beats every utility (base styles go in `@layer base`); HeroUI keeps its
   own palette in `hero.ts` that token changes never reach.
10. **JSX traps:** a block comment between attributes silently swallows the next attribute;
    `String.replace("_", " ")` replaces only the first match (use `/_/g`); primary content
    behind `whileInView` is invisible until scrolled (use a mount animation).
11. **`NEXT_PUBLIC_*` is build-time inlined** — setting it on a command does nothing to a
    running server.
12. **Kiosk captures are portrait 1080×1920.** Landscape renders a layout the kiosk never
    shows — EngiRent redid 12 screenshots over it.
13. **Charts are validated, not eyeballed.** The beige palette cannot carry a six-series
    categorical chart; most charts should use one hue (`docs/DESIGN-SYSTEM.md` §2.2b).
14. **On the shared host, stop a process by task name, port, or a PID from this same command —
    never by name or command-line content.** An interactive recovery command matched every
    process on the box whose command line contained `dist.index.js`, a generic compiled-Node
    convention EngiRent's own API plausibly shares; its port-5000 process restarted a few
    minutes later. `docs/decisions/shared-server-process-safety.md` has the full account.
15. **New UI follows the references and designs already used** (owner, 2026-11-08: "when adding
    new UI features or pages make sure to follow the References and Designs we Used … Always add
    that to the Rules"; `CLAUDE.md` §1 rule 2a). Phase 5E adds many surfaces (subscriptions,
    penalties, chat, stock, the return status, new admin pages); each is composed from the gated
    template (design-system tokens, gated elements and components, `design/references/`) and
    names what it reuses in its `NOTES.md` and `gate.json`, so the new features read as part of
    the redesign rather than bolted on.
