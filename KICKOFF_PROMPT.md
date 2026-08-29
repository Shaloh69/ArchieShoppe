# KICKOFF_PROMPT.md

Copy everything in the code block below and paste it as your **first and only** message
in a fresh Claude Code session, opened at the root of the ArchieShoppe/UniThrift repo,
after you've dropped `CLAUDE.md`, `00-START-HERE.md`, `TEMPLATE-LINKS.md`,
`FOLDER-STRUCTURE.md`, and the `phases/` folder into the repo root and committed them on
a `redesign/phase-0-audit` branch.

**What "one prompt" actually means here, honestly:** this is designed to run through all
8 phases without you re-prompting it between phases. It is not designed to run with zero
human involvement ever — authorizing a new device on your Tailscale tailnet requires a
click in the Tailscale admin console that no CLI flag replaces, and a handful of other
conditions (listed in `CLAUDE.md` §7 — destructive actions, security findings, the final
merge to `main`) are deliberate, narrow stops. Cloudflare Tunnel setup does NOT require
an interactive step here — this project uses a Quick Tunnel, which needs no login or
account (see `phases/PHASE-6-infrastructure-selfhost.md` for what that trades off). Read
`CLAUDE.md` §6 and §7 before pasting this if you want to know exactly when you'll be
pinged versus when it just keeps going.

Fill in the bracketed placeholders before pasting.

---

```
Read CLAUDE.md, 00-START-HERE.md, TEMPLATE-LINKS.md, ADMIN-METRICS.md, and
FOLDER-STRUCTURE.md, then every file in phases/, in full, before doing anything else.

Context: this is UniThrift, a smart-locker second-hand marketplace for UCLM students,
currently deployed on Render + Aiven MySQL, being redesigned (beige-forward design
system, per-page templates, full animation layer, kiosk ad loop) and migrated to
self-hosting on a server PC named "desktop-gklhcri" reachable over Tailscale, fronted by
a Cloudflare Quick Tunnel (no custom domain, no Cloudflare account needed — public access
is via whatever *.trycloudflare.com hostname it's assigned). My Tailscale tailnet already
includes this dev machine and desktop-gklhcri; SSH access to desktop-gklhcri is at
[Check the other projects mainly Ecocharge they have the same pc server]. My PayMongo dashboard API key with webhook-management permission
is available in [I dont have it for now find work arounds] for the
webhook-URL auto-update script in Phase 6.

Before writing any code: summarize back to me, in your own words, what this system does,
what the 8 phases are, and what CLAUDE.md section 7's stop conditions actually mean in
practice. This is the only thing in this whole run I want to review before you start —
once I confirm you've understood it correctly, do not stop again to ask "should I
continue" or to report routine progress. I will not be re-prompting you between phases.

Once I confirm your understanding, run the entire project to completion, phase by phase,
exactly as CLAUDE.md and the phases/ files specify:

- Create docs/PROGRESS.md in Phase 0 §0.0 and keep it current from that point on — this
  is what lets you survive a context /clear without losing the thread, and it is why a
  single prompt is enough to drive this whole project. Before you ever clear context or a
  session would otherwise end mid-project, update it with exactly where things stand and
  the next concrete step, then resume from it automatically in a new context — you do not
  need me to tell you to keep going, PROGRESS.md's existence is your instruction to
  continue.
- Work each phase's checklist in full, merge each finished phase into
  redesign/integration yourself once its checklist and tests pass (CLAUDE.md §5) — this
  does not require asking me.
- Move to the next phase immediately after the current one's Definition of Done is fully
  checked. Do not pause between phases for a status update or confirmation.
- The ONLY things that should make you stop and wait for me are the five conditions
  listed in CLAUDE.md §7 — interactive human-only actions (tell me exactly what to
  click/run), genuinely destructive/irreversible actions, security findings (fix
  immediately, then tell me), the final redesign/integration → main merge, and real
  architectural ambiguity where the phase files don't already resolve it. Everything else
  — including ordinary implementation decisions, which real template detail to follow,
  minor bugs you find and fix along the way — is yours to handle and keep moving.
- If you hit one of those five stop conditions, update docs/PROGRESS.md with the blocker
  clearly stated before you stop, so that whether I respond in this same conversation or
  a fresh one, resuming is unambiguous.
- When all 8 phases are genuinely complete (Phase 7's Definition of Done fully checked),
  stop, give me the final summary from docs/reports/phase-7-final-report.md, and wait for
  me at the redesign/integration → main merge decision — that final merge always waits
  for me regardless of everything else having run autonomously.

Work in small, verifiable commits as CLAUDE.md describes throughout.
```

---

## Why this is safe to leave running

- **`docs/PROGRESS.md` is the actual continuity mechanism**, not the conversation itself
  — so even if Claude Code's context fills and it needs to `/clear` several times across
  an 8-phase project (expected, not a failure — see `CLAUDE.md` §6), it resumes on its
  own from that file rather than needing you to notice and re-prompt it.
- **The five stop conditions in `CLAUDE.md` §7 are deliberately narrow and deliberately
  non-negotiable** — they exist specifically so "runs unattended" doesn't mean "runs
  unattended through a database-dropping mistake" or "runs unattended past a point that
  actually needed your Tailscale approval." Read that section once; it's short.
- **Phases 0–5 run against a local/staging database** (`CLAUDE.md` §2), so even a long
  autonomous run isn't putting real customer wallet balances or pending refunds at risk
  until Phase 6, which has its own backup-first requirements on top of this.
- If you'd rather review at phase boundaries anyway — nothing forces you not to. Just
  read `docs/PROGRESS.md` whenever you want a status check; you don't have to wait for it
  to stop and tell you.
