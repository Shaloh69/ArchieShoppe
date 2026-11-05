# motion/modal-motion

Modal in/out

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m2-fade-pattern-dialog-frames.png (1600x888) | https://m2.material.io/design/motion/the-motion-system.html | Material Design 2, The motion system: figure "The fade pattern can be applied to UI elements that enter or exit the screen, such as dialogs." (its own mp4, 5.0 s), 16 frames at 0.31 s steps | 2026-11-05 | yes, design only: the figure's frames only; a wireframe grid; a simple dialog with three list rows fades in with its scrim (0.94 s), holds, and fades out with the scrim (2.19 s); then a menu fades in from the overflow button (3.1-3.5 s) |
| ref-02-m2-modal-bottom-sheet-frames.png (1600x756) | https://m2.material.io/components/sheets-bottom | Material Design 2, Sheets: bottom, figure "Use a visible scrim with modal bottom sheets to inform users they cannot interact with the rest of the screen." (its own mp4, 2.6 s), 16 frames at 0.16 s steps | 2026-11-05 | yes, design only: the figure's frames only; a "Sports" collection; the overflow is pressed, the scrim comes up and a bottom sheet (Share, Get link, Edit name, Delete collection) slides up (0.81-0.97 s); a tap on the scrim slides the sheet down (1.94 s) as the scrim fades (2.10 s) |

Both drawn from the docs' own figure videos (`qa/.frames.mjs`).

## What the real app has

- The gated `components/modal` (`Modal`, `ConfirmDialog`, `FormDialog` on a native `<dialog>`): **in**: scrim fade 160 ms,
  panel rise 180 ms, on a phone the form kind is a bottom sheet rising 240 ms; reduced motion keeps only the fade. **Out is
  instant**: the panel's content unmounts and `dialog.close()` runs at once.
- Every confirm, form and the how-it-works tour use it; focus returns to the opener on `close`.

## What we take

- ref-01: **a dialog leaves the way it came, a short fade with its scrim**, quicker than it arrived. Ours: 140 ms, the panel
  fades and settles 4 px down and to 0.98, the scrim fades with it; then the real `close()` runs (focus goes back after).
- ref-02: **the bottom sheet leaves by sliding back down while the scrim fades**. Ours: on a phone the form sheet slides
  down 32 px and fades in 180 ms; the scrim fades over the same time.

## What we deliberately do not take

- ref-01: the menu's growth from its button (menus are not modals here).
- ref-02: dragging the sheet down (no drag-to-dismiss; Escape, the close button, Cancel and the backdrop-free design stay
  as gated).
- Never: an exit that blocks a second open (opening during the exit cancels it), focus returning before the dialog has
  closed, motion under reduced motion or in QA mode.

## Our states to design

- **in** (gated): scrim fade 160 ms, panel rise 180 ms, sheet rise 240 ms on a phone.
- **out**: dialog 140 ms fade + settle; sheet 180 ms slide down; scrim fades with them; `close()` after.
- **reopen during out**: the exit stops, the dialog stays open.
- **still**: reduced motion / QA mode: `close()` at once (gated behaviour).
- The harness draws the out held at its midpoint for the dialog and the sheet.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/modal-motion?live=modals` (the real `ConfirmDialog` and `FormDialog`):
1. **Dialog out**: Cancel sets `data-closing`, the panel runs `modal-out` (140 ms) while the dialog is still `open`; then
   the dialog is closed, the panel is gone and focus is back on the opener.
2. **Sheet out** (390 wide, the form): runs `modal-sheet-out` (180 ms), then closes.
3. **Escape** leaves the same way.
4. **Reopen during out**: pressing the opener again during the exit keeps the dialog open and drawn.
5. Reduced motion: closing is immediate (no `data-closing`), focus still returns.

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-m2-fade-pattern-dialog-frames.png` (1440),
`review/side-by-side-ref-02-m2-modal-bottom-sheet-frames.png` (390); current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion, checked on the real dialogs (works spec, Web Animations API, QA mode off): the confirm's panel runs
`modal-out` for 140 ms (to opacity 0, 4 px down, scale 0.98) while the dialog is still `open` with `data-closing`, then
the real `close()` runs; at 390 the form's panel runs `modal-sheet-out` for 180 ms (to 32 px down, opacity 0); the scrim
fades over the same time (`modal-scrim-out`). The harness holds both halfway (0.5 opacity, scrim at half). As ref-01 the
dialog leaves with its scrim, quicker than it arrived (in 180 ms, out 140 ms); as ref-02 the sheet slides back down.

- **ref-01 matches in intent:** the dialog and its scrim fade out together, and quickly.
- **ref-01 deliberately differs:** a slight settle (4 px, 0.98) so the leave mirrors our rise in; no menu motion.
- **ref-02 matches in intent:** on a phone the sheet slides down as the scrim fades.
- **ref-02 deliberately differs:** no drag-to-dismiss; the scrim does not close a modal here (gated rule).
- The gated modal is unchanged at rest (its visual set passes 12/12) and every gated item that opens one still passes its
  works spec with the exit in place (modal, tutorial, onboarding-art, seller-banner, top-up-form, cashout-form: 27/27 after
  one re-run of a seller-banner test that timed out under a parallel gate's load).

Works (`qa/tests/works/shop/motion-modal-motion.works.spec.ts`, 4/4 with the real ConfirmDialog and FormDialog): Cancel sets
`data-closing` and runs `modal-out:140` while the dialog is still open, then it closes, the panel is gone and focus is back
on "Remove item"; Escape leaves the same way; pressing the opener again during an exit cancels it (open, no
`data-closing`, the panel drawn); at 390 the form runs `modal-sheet-out:180`, closes, and focus returns to "Edit name";
under reduced motion closing never sets `data-closing` and focus returns at once.
