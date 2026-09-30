# START HERE — UniThrift Full Redesign & Self-Hosting Migration

Hey Hubs — this is the entry point for the whole effort. Read this once, then hand the
repo (with these files dropped in) to Claude Code.

## What you're getting

A phased rebuild of **ArchieShoppe / UniThrift**'s entire front-end presentation layer
(kiosk, buyer/seller web app, admin panel), plus:

- a new beige-forward design system with a real extended palette
- a template-per-page workflow with real, linked reference templates
- a full audit of the actual DB schema, turned into a real set of new admin metrics,
  views, and read-only endpoints — locker fleet utilization, order funnel/velocity, the
  CV verification pipeline's own performance, inventory health, platform financial
  liability, user growth, and a live admin activity feed (see `ADMIN-METRICS.md`)
- a full animation/motion layer (loading screens, page transitions, kiosk ad loop)
- a unique animated background concept tied to what UniThrift actually is
- a Playwright-based "implementation vs. template" visual QA loop
- a full API + server audit and test suite
- migration of hosting off Render onto your own server PC (`desktop-gklhcri` on
  Tailscale), fronted by a Cloudflare **Quick Tunnel** (no login/account/DNS setup
  required — trades a stable custom domain for a random `trycloudflare.com` hostname;
  see `phases/PHASE-6-infrastructure-selfhost.md` for what that trade actually involves)
- a second, dedicated Kiosk PC that will join the same Tailscale network later
- ESP32 firmware kept exactly as-is (it already owns the 6 solenoids) — untouched except
  for whatever endpoint/URL changes the hosting migration requires

## How the files fit together

1. **`CLAUDE.md`** — the rulebook. Claude Code auto-loads this every session. If you ever
   feel Claude Code is "forgetting" the design system or skipping visual QA, that means
   context got long — that's expected over a project this size (see §6 in that file for
   how it's designed to recover from that on its own).
2. **`FOLDER-STRUCTURE.md`** — where every file, doc, and screenshot lives. Read this once
   so you know where to look for things while it's running.
3. **`TEMPLATE-LINKS.md`** — the actual template URLs, one set per page/route, plus how to
   adapt each one to the beige palette. This is what "every page has a template" means in
   practice.
4. **`ADMIN-METRICS.md`** — the actual DB schema (per `Analyzation.md` §4) turned into a
   concrete set of new admin metrics, views, and the read-only endpoints needed to power
   them. This is what "show everything useful" means in practice — feeds directly into
   Phase 2's expanded admin route list.
5. **`phases/PHASE-0` through `PHASE-7`** — do these in order. Each is scoped to be
   completable and checkable on its own; each ends in a checklist.
6. **`KICKOFF_PROMPT.md`** — literally paste this into a fresh Claude Code session in the
   repo root to start the whole project. It's built to run through all 8 phases from that
   one message — see the note below on how that actually works.

## How this runs — one prompt, not one phase at a time

`KICKOFF_PROMPT.md` is written to drive the entire project to completion from a single
message, not just Phase 0. The continuity across Claude Code's own context limits is
handled by `docs/PROGRESS.md` (created in Phase 0, kept current throughout) — Claude Code
updates it before it ever needs to `/clear`, then picks up exactly where it left off, so
you don't need to notice a session ended and re-prompt it.

It will still stop and wait for you at a short, fixed list of moments — not because the
project stalled, but because these genuinely need a human: authorizing a new device on
your Tailscale tailnet requires a click in the Tailscale admin console no CLI can
substitute for, plus anything destructive/irreversible, any security finding (fixed
immediately, but you're told), and the final merge into `main` at the very end.
Cloudflare setup is NOT one of these stops — Quick Tunnel needs no login. Everything else
— moving between phases, merging into the `redesign/integration` branch, fixing bugs it
finds along the way — happens without asking. The full list of stop conditions is
`CLAUDE.md` §7, and it's short on purpose.

If you'd rather babysit it anyway, nothing stops you — read `docs/PROGRESS.md` any time
for a live status check instead of waiting for it to report in.

## Before you start

- [ ] Confirm Tailscale is running on both your dev machine and `desktop-gklhcri`, and
      `tailscale status` shows it reachable.
- [ ] Confirm you have SSH (or RDP, but SSH is much better for Claude Code to drive)
      access from your dev machine to `desktop-gklhcri` over the Tailscale IP.
- [ ] Nothing to prepare for Cloudflare — Quick Tunnel needs no account, no domain, and
      no login step. If you decide later you want a stable custom domain instead of a
      random `trycloudflare.com` hostname, that's a separate future upgrade documented at
      the end of `phases/PHASE-6-infrastructure-selfhost.md`, not something to set up now.
- [x] ~~Back up the current MySQL (Aiven) database and `/tmp/uploads` images before
      Phase 6.~~ **No longer applicable.** The Phase 0 audit found the Aiven database and
      the Supabase storage bucket both deleted, and the owner confirmed the teardown was
      deliberate: the new host gets a schema created from scratch. There is nothing to back
      up. See `docs/decisions/schema-from-scratch.md`.
      Replaced by: make sure the *new* server's backup job works from day one, because it
      will be the only copy of the data (`PHASE-6` §6.6).
- [ ] Have your PayMongo dashboard login handy for Phase 6 — the webhook-URL auto-update
      script needs a PayMongo API key with permission to update the registered webhook,
      since the Quick Tunnel's hostname can change and that registration has to follow it.
- [ ] Know roughly which node you want to run: recommend Node LTS 20/22 and Python 3.11
      on `desktop-gklhcri` — Phase 0 will actually check what's installed rather than
      assume.

## A note on scope

This is a large effort split across 8 phases, genuinely large enough that Claude Code
will need to clear its own context multiple times along the way — that's expected, not a
sign anything's wrong, and `docs/PROGRESS.md` is specifically there so that doesn't cost
you anything in oversight. What it does mean: check in on `docs/PROGRESS.md` periodically
out of your own curiosity if you like, but you don't need to babysit phase transitions —
that's the point of running it this way instead of the old one-phase-per-session pattern.
