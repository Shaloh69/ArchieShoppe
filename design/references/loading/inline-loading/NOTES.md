# loading/inline-loading

Button / inline

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-carbon-inline-loading-frames.png (1200x966) | https://carbondesignsystem.com/patterns/loading-pattern/ | Carbon Design System, Loading pattern: figure "Example of an inline loading indicator" (its own GIF, 104 frames, 3.3 s), 12 frames evenly spaced with times from the GIF's delays | 2026-11-05 | yes, design only: the figure's frames only; a "Set system password" modal: the pointer presses Submit (0.9-1.1 s), the Submit button is replaced in place by a small spinner and "Submitting..." (1.3-2.1 s), then a green check with the same line (2.3-3.3 s); Cancel stays as it was |
| ref-02-dribbble-button-states-frames.png (1600x966) | https://dribbble.com/shots/2323892-Button-with-success-error-states | Dribbble shot 2323892, Button with success/error states (Andrei Mironov); 12 of its GIF's 454 frames (9.1 s), evenly spaced, times from the GIF's delays | 2026-11-05 | yes, design only: the shot's GIF frames only, on a pale pink ground: a white pill with an arrow; pressed, it narrows to a circle with a spinner (0.8-1.6 s), turns red with "!" (2.5-3.3 s), is pressed again and spins (4.1-4.9 s), turns green with a check (5.8 s), the green floods the frame (6.6-7.4 s), then it returns to the arrow pill (8.2-9.1 s) |

Both drawn from their GIFs with System.Drawing (frame delays read from the GIF).

## What the real app has

- The gated `elements/button` already has `loading`: a spinner over the label, the same width, `aria-busy`, `aria-disabled`
  (focus stays), press does nothing. What is missing is what happens **after**: today every page writes its own
  "saved!" toast or nothing, and an error is a toast that hides the reason away from the button that caused it.
- Real short actions in the shop that need it: save / unsave (`POST` / `DELETE /api/wishlist/:id`), mark a notification
  read, cancel a top-up request, become a seller, copy a code. They answer in well under a second normally; the API's
  `message` is the reason on failure (`toastErrorMessage` / `modalErrorMessage` turn errors into words).

## What we take

- ref-01: **the control itself says it is working, in place, with a short word** ("Submitting…" where Submit was), and
  **the result is said in the same place** (a check with the line), the rest of the form untouched. Ours: `AsyncButton`
  keeps the gated busy button while the request runs, then shows the outcome on the button for a moment ("Saved" with a
  check) before returning to its label; `InlineStatus` is the same idea for a line of text ("Saving…" → "Saved").
- ref-02: **the button goes back to itself after the result**, and **an error is shown on the control that failed and can
  be pressed again**. Ours: success holds 1.2 s then the label returns; an error keeps the label, turns the line under it
  into the API's reason with a warning glyph, and the button stays pressable to try again.

## What we deliberately do not take

- ref-01: the full blue button turning into a text line (ours keeps the button's box, no layout jump).
- ref-02: the pill shrinking to a circle (the label disappears; a screen reader user loses the name), the green flood over
  the screen, colour as the only sign (ours: a check glyph and the word).
- Never: a success shown before the API said so, an error without its reason, a busy button that can be pressed twice.

## Our states to design

- **AsyncButton**: idle, busy (gated loading), done (check + done label, 1.2 s, then idle), failed (label back, the reason
  under it in critical ink with a warning glyph, pressable). Variants: primary, outline, ghost; sizes sm / md.
- **InlineStatus**: saving ("Saving…"), saved (check, "Saved"), failed (warning, the reason), idle (nothing, no space
  jump: the line keeps its height).
- Reduced motion: no spinner rotation (the gated button's own rule), outcome swaps without the fade. Announced through a
  polite live region.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/loading/inline-loading?live=save&item=<id>` (signed in as a real buyer, a real listed item):
1. **Save**: pressing "Save item" makes one `POST /api/wishlist/:id`; the button is busy (aria-busy) while it runs; then
   "Saved" with the check; the DB has the wishlist row; after 1.2 s the button returns to its label ("Remove from saved").
2. **No double request**: pressing again while busy sends nothing more.
3. **Failure**: with the API answering 404 (an item that does not exist), the button returns to its label, the line under
   it says the API's own message, and no row is written; offline says "You're offline".
4. **Inline line**: the same action through `InlineStatus` shows "Saving…" then "Saved", and the line keeps its height in
   every state (no layout jump).
5. Reduced motion: the spinner does not rotate; the outcome still shows.

## Reference comparison

Side-by-sides (1440): `review/side-by-side-ref-01-carbon-inline-loading-frames.png`,
`review/side-by-side-ref-02-dribbble-button-states-frames.png`; current captures at 390, 768, 1440 in `review/`. Read
2026-11-05.

Motion checked against the references' timing: ours is busy for exactly as long as the request (no fake minimum), the
done word holds 1.2 s (ref-02's success holds about 1 s before it returns), then the label returns; the swap is a 160 ms
fade; the failed reason stays until the next press.

- **ref-01 matches in intent:** the control says it is working in place and the result is said in the same place (a
  check with the word), the rest of the form untouched; the inline line ("Saving…" → "Saved") is ref-01's in-place line.
- **ref-01 deliberately differs:** the button keeps its box while busy (the gated spinner over the label) instead of
  turning into a text line.
- **ref-02 matches in intent:** the button returns to itself after the result; a failure is shown on the control that
  failed and it can be pressed again.
- **ref-02 deliberately differs:** no shrink to a circle (the name would be lost), no colour flood, never colour alone:
  a check or a warning glyph and words, and the API's own reason under the button.
- Honest weak spot: the done word can be longer than the label ("Marked read" vs "Mark as read"), so the outline button
  widens by a few pixels for 1.2 s; pages should pick done words no longer than the label.

Works (`qa/tests/works/shop/loading-inline-loading.works.spec.ts`, 4/4 against the real local API and DB, a throwaway
buyer and a real listed item): one `POST /api/wishlist/:id` however many times it is pressed while busy (aria-busy on the
button), then "Saved" with the check, the wishlist row in the DB, and after the hold the label "Remove from saved"; an item
id that does not exist shows the API's own "Item not found" under the button, the label back, no row written; offline
shows "You're offline. Nothing was changed."; the InlineStatus line says "Saving…" then "Saved", writes the row and keeps
the same height in idle, busy and done; under reduced motion the busy spinner has no running animation.
