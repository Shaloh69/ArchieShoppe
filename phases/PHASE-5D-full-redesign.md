# PHASE 5D — Full redesign of every page, component and element (owner-directed)

**Owner ruling, 2026-10-30:** *"Lets do a next session Purely Redesigning the whole System.
Each Page from admin to Shop to Kiosk. All of the templates you got are just images from the
main page, Practically Unusable. The Design we have today will be scrapped All together and
will need a new Design."* Two rules came with it, now `CLAUDE.md` §1.1 and §1.2, which the
owner said must be obeyed regardless:

1. Each component, page, element, sprite, loading screen, animation (top-ups, moving
   elements) and the theming has its own set of references, and is built from them.
2. Never start a new page or component unless the current one passes extensive Playwright
   comparison testing.

This phase supersedes the unfinished parts of Phase 5B (§5B.7's page-by-page revamp): that
work restyled the current design; this replaces it. Out of scope, as always (`CLAUDE.md`
§2): business logic, API contracts, the DB schema, WebSocket shapes. Keep every flow's
behaviour and every string the functional specs rely on unless the spec is updated with a
reason.

Branch: `redesign/phase-5d-full-redesign`, stacked on `redesign/phase-5c-paymongo-gateway`.

## 5D.0 — Clean slate and rules (2026-10-30)

- [x] Deleted every captured template (`design/templates/`, 65 files, gallery/search page
      screenshots) and the scratch captures (`design/screenshots/`, `design/qa-report/`,
      gitignored). `design/baselines/` kept: it guards the live system until each page's
      baseline is replaced by its redesign.
- [x] New structure: `design/references/{theming,elements,components,sprites,loading,
      motion,pages/{shop,admin,kiosk}}/<item>/` with `NOTES.md` per item (105 items),
      `README.md` (what counts as a reference) and `INDEX.md` (status per item, work order).
- [x] Rules written into `CLAUDE.md` §1.1/§1.2 and the per-turn gates hook.

## 5D.1 — Gate tooling, before any design work (§1.2 cannot be met without it)

- [ ] A reference capture script that saves one design at full resolution from a single
      URL and refuses search/gallery/collection URLs; writes the row into the item's
      `NOTES.md`. (The old `_scratch-capture-refs.ts` captured whole search pages; deleted.)
- [ ] `npm run compare -- <item>`: Playwright capture of an item beside each of its
      references, saved to the item's `review/` folder.
- [ ] Visual projects per viewport: shop and admin at 390x844, 768x1024, 1440x900; kiosk
      at 1080x1920. Redesign specs use `maxDiffPixelRatio: 0.005` (the current 2% hid real
      changes three times in October: §5B.7 notes in `docs/PROGRESS.md`).
- [ ] A component harness route per app (shop already has `/design-system`) that renders
      every variant and state of each element/component for isolated captures.
- [ ] Frozen fixtures for every data-driven page state (`qa/fixtures/visual/`), so loading,
      empty, error and populated are all deterministic.
- [ ] A `stable` runner: the item's visual set three times in a row, no updates between.

## 5D.2 — Theming

- [ ] References for every `theming/` item in `INDEX.md`, each with `NOTES.md`.
- [ ] New token set in `packages/design-system/` (palette, type, spacing, radius, shadow),
      WCAG AA checked by script, decision recorded in `docs/decisions/`.
- [ ] Theming gated (§1.2): the token sheet and type specimen on each app's harness page.

## 5D.3 — Elements, then components, each gated in isolation before the next

- [ ] Every `elements/` item: references, built, gated (`INDEX.md`).
- [ ] Every `components/` item: references, built, gated (`INDEX.md`).

## 5D.4 — Sprites, loading screens, motion

- [ ] Every `sprites/` item: references, built, gated.
- [ ] Every `loading/` item: references, built, gated.
- [ ] Every `motion/` item: motion references (video or frame strips with timing), built,
      checked frame by frame, reduced-motion variant, gated.

## 5D.5 — Pages, one at a time, in INDEX order

- [ ] Shop: every `pages/shop/` item gated.
- [ ] Admin: every `pages/admin/` item gated.
- [ ] Kiosk: every `pages/kiosk/` item gated (portrait 1080x1920; the open-locker button
      flow and its 5 s countdown stay as built on 2026-10-29).

## Definition of done

- [ ] Every row in `design/references/INDEX.md` is Refs, Built and Gated.
- [ ] Nothing from the scrapped design remains in the apps (old classes, components,
      baselines); the full visual suite passes clean three runs in a row.
- [ ] Functional specs (API audit, kiosk flows, shop flows) pass; `next build` for all apps.
- [ ] `docs/PROGRESS.md` updated: this phase complete, next phase named.
