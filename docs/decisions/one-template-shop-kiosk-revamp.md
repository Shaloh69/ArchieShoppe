# One overall template; revamp shop and kiosk only; admin stays in the full test

Date: 2026-11-04. Owner ruling (the owner's words: "This time we only need one Overall Template
not all Shop Kiosk and admin having their own set to save time. Also apply the revamp only on
Shop and Kiosk. But still run the full test with admin. Add the new pages in admin also with
templates in mind. Etc.").

Supersedes: the per-app reference sets of `CLAUDE.md` §1.1 (2026-10-30, "nothing shared") and
the scope of the revamp in §1.2 and G13 (every app). Everything else of 2026-10-30 stands: real
references checked by eye, the §1.2 gate, "works, not just looks", additive backend.

## What it means

| Question | Decision |
|---|---|
| What is the template? | The shop's items in `design/references/` (theming, elements, components, sprites, loading, motion), the ones already built and gated. One token layer, one set of elements and components. |
| Does the kiosk gather its own references? | No for anything the shop already has (theming, button, text-input, chip-badge, status-pill, price, code-display, item-card, toast, receipt-summary, state-block, connection-banner, mascot, icon-set, loaders, press-feedback): it reuses them at touch scale (bigger targets, 1080x1920). Yes, with the usual two checked references, for what has no shop equivalent: keypad, screen-header, overlay, camera-capture, locker-unlock, idle-prompt, qr-code, attract and instruction art, and the kiosk-only motion (attract loop, code entry feedback, unlock and capture countdowns, success, idle warning, screen transitions). |
| Do pages still need references? | Pages cite the template items they compose in `NOTES.md` "What we take" and list them in `gate.json` `"reuses"`; the gate then needs no reference images for the page, but it checks that each named item has a passing `review/GATE.md`. A page that introduces a layout no template item covers adds references as before. |
| What is revamped? | Shop and kiosk: every existing page gets a different layout and new content (G13), with before captures. |
| What happens to admin's existing pages? | Nothing: they keep their design and layout. They are not items to rebuild and have no `review/` evidence of their own. |
| What does "run the full test with admin" cover? | Every gate's step 7 runs admin's whole visual suite (`visual-admin`), steps 8 and 9 cover admin's typecheck and `next build`, and the functional specs and API audit run as before. Admin's baselines are never updated to make a shop or kiosk gate pass; shared code (`packages/design-system`) that moves an admin pixel is a defect. |
| Which admin pages are added? | The NEW admin rows in `INDEX.md`: orders, order-id, user-id, refund-id, locker-id, listing-id, alerts and the four analytics pages (sales, commissions, refunds, payouts), each with its NEW ENDPOINT where `INDEX.md` says so (API-tested first, additive). |
| How are they gated? | Like any item: works spec against the real API and DB, visual baselines at 390, 768 and 1440, stable 3 runs, suite, typecheck, build. They are built from the template (its tokens, elements and components) and add references only for a new component kind (event timeline, photo comparison, alert feed). |

## What changed on disk

- `CLAUDE.md` §0 (the ruling), §1.1 (one template), §1.2 (revamp scope), §3 (one token layer).
- `design/references/INDEX.md`: new header; 86 rows marked **—** (64 admin, 22 kiosk) with what
  covers each; 3 admin component rows kept (event-timeline, photo-compare, alert-feed) because
  the NEW admin pages need component kinds the shop does not have.
- `qa/scripts/gate.ts` step 1 and `qa/scripts/_item.ts`: `gate.json` accepts `"reuses": [ids]`.
  An item with `reuses` needs no reference images; each named item must have a `review/GATE.md`
  containing `GATE PASS`, and "What we take" must name each one. Items with their own references
  are checked exactly as before.
- `phases/PHASE-5D-full-redesign.md` (§5D.4, §5D.5, definition of done) and `docs/PROGRESS.md`.
- **Folders (2026-11-04):** the 86 stub folders of the rows marked — were removed from `design/references/admin/` and `design/references/kiosk/` (each held only an empty NOTES.md stub, checked before removal). What is left: shop 72 item folders (the template), kiosk 33 (its own items and every page), admin 14 (3 components and the 11 NEW pages). `FOLDER-STRUCTURE.md` and `design/references/README.md` show the layout.

## Open points, decided when they are reached (not blocking)

1. **How admin gets the template's components.** Admin is a separate Next app and `client/shop/components/`
   is not importable from it (the repo deliberately keeps per-app copies, see
   `docs/decisions/phase-5b-shared-component-duplication.md`). When the first NEW admin page is
   built, either copy the few components it needs into `client/admin/components/` (the existing
   rule, cheapest) or move them to `packages/design-system/`. Decide then, record it here.
2. **Mixed look in admin.** The new admin pages will use the template's look inside admin's
   current shell (sidebar, top bar), so they will not match the untouched admin pages exactly.
   That follows from "admin is not revamped" and is accepted; flag it to the owner when the
   first page is shown so they can say whether admin's tokens should follow later.
3. **Kiosk scale.** The kiosk uses the shop tokens at touch scale. The scale (minimum target
   size, type steps) is written once in `elements/button/NOTES.md`-equivalent when the
   first kiosk page is built, as a "touch scale" note on the first kiosk page's `NOTES.md`.

## Flat tree (same day, after the owner asked why kiosk and admin still had folders)

The first pass kept `design/references/{shop,kiosk,admin}/` and only removed the duplicates. The
owner wanted no per-app folders at all, so the tree is now flat:

- `design/references/<kind>/<item>/` for theming, elements, components, sprites, loading, motion;
  `design/references/pages/<app>-<route>/` for pages (the app prefix keeps `shop-help`, `kiosk-help`
  and `admin-order-id` apart). 119 folders moved with `git mv`, no name collided.
- The app of a non-page item is `"app": "kiosk"|"admin"` in its `gate.json` (shop when absent); the
  19 kiosk-only and admin-only items already have it.
- `qa/scripts/_item.ts` `parseItem` takes `<kind>/<folder>` and still accepts the old
  `<app>/<kind>/<item>` (refusing `admin/theming/palette`, which is the shop's, not an admin item).
  `npm run gate -- <kind>/<folder> --static` runs only the four file-based checks, writes nothing, and
  was run for all 25 gated items after the move: all pass. Specs, baselines and `qa/tests/**/<app>/`
  did not move, so the browser steps are unaffected.
- 298 text files had their `design/references/<app>/...` paths rewritten (code citations, NOTES,
  INDEX, PROGRESS history), by rule, then checked for leftovers.

## Kiosk foundation (2026-11-05, owner: "start the kiosk while we wait")

- **Tokens.** `client/kiosk/styles/globals.css` imports the template's token layer (`themes/shop.css`,
  `shop-type.css`, `shop-space.css`, `shop-icon.css`, `shop-imagery.css`) after `theme.css`. They add new
  names only (checked: no custom property in them is also in `theme.css`, and no kiosk or shared-react
  markup uses `photo-img`, `photo-hairline`, `spot` or `icon-duotone`), so kiosk pages not yet rebuilt keep
  their pixels. The template's fonts (Bricolage Grotesque, Figtree) are loaded in the kiosk too.
- **Touch scale (open point 3 above, now decided).** `client/kiosk/styles/kiosk-scale.css` re-sets only the
  `--type-*` and `--spacing-sp-*` values under `html[data-surface="kiosk"]` (display 104 px, title-1 72, body
  28, caption 20; sp-9 112 px), plus `--kiosk-target` 88 px (about 2 cm on a 21.5-27" 1080p portrait panel),
  `--kiosk-target-secondary` 72 px and `--kiosk-key` 120 px. Families, weights and colours stay the
  template's. The first kiosk page's NOTES.md repeats this under "Touch scale".
- **Components.** As decided for admin (open point 1), the kiosk gets per-app copies of the template
  components it composes (`client/kiosk/components/<name>/`), each citing its shop source and its gated
  reference folder, under the existing per-app rule (`phase-5b-shared-component-duplication.md`).
