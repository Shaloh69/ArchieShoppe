# components/tutorial

How-it-works modal

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-onboarding-modal.png (1600x1200) | https://dribbble.com/shots/5673428-Onboarding-modal | Dribbble shot 5673428, Onboarding modal (Michael McKeever) | 2026-11-05 | yes, design only: the one shot's own image, a white dialog over a dimmed app with a centred title, an illustration tile, two lines of body, "Skip this tour" quiet at the left and a solid "Take the quick tour" at the right, a close X at the top right; no site chrome |
| ref-02-dribbble-progress-bar-modal.png (1600x1200) | https://dribbble.com/shots/14559212-Progress-Bar-Modal-Wizard-Stepped-Walkthrough | Dribbble shot 14559212, Progress Bar Modal, Wizard / Stepped Walkthrough (Nathan Allsopp) | 2026-11-05 | yes, design only: the one shot's own image, a monitor mockup on a plain blue ground showing a dialog with a title and a subtitle, a four-step progress row (Define done with a check, Measurements current, Timeframes, Confirm), a divided body, and Back (quiet) and Continue (solid) at the bottom right; no site chrome (the screen behind the dialog is the shot's staging) |

Both were downloaded from the shot's own image URL (found with the browser on the shot page) because `npm run ref` found no
image on either page.

## What the real app has

- No backend: the tour is static copy about the real flow, and "seen" is a per-browser flag (`ut_tutorial_seen` in
  localStorage), as the old `tutorial-modal.tsx` did. The copy keeps to what the pages do: a 6-character code, "Photographed on
  drop-off" (never "verified"), wallet top-ups approved by an admin, no cash changes hands. No fee or price is quoted (the
  fee comes from the API, never typed here).
- Built on `components/modal` (kind form: a bottom sheet on a phone, a centred dialog from 768, scrim never closes it),
  `components/stepper` for "where am I", `components/tabs` SegmentedControl for Buying / Selling, `components/button`.

## What we take

- ref-01: **a tour is a short card, one idea at a time**: a title, an illustration tile above two lines of body, a quiet
  "Skip tour" at the left and the solid action at the right, a close X. Ours puts a glyph tile (the step's one picture) above
  the body.
- ref-02: **a progress row on top of the dialog and Back / Continue at the bottom right**, with finished steps checked. Ours is
  the shop's Stepper (finished steps are buttons, so going back is one press) and the last step's button says "Got it".

## What we deliberately do not take

- ref-01: the purple, the confetti shapes, the sample list rows as the picture, the two-choice "Take the quick tour" opening
  (our dialog starts on step 1; Skip is always there).
- ref-02: the monitor and the blue ground, the form fields, the small type, the step labels as the only text (ours also
  says "n of N").
- Never: a code, a price or a fee typed in the copy; the word "verified".

## Our states to design

- Track: Buying (4 steps), Selling (5 steps). Step: first (Back disabled), middle, last (Got it). Switching track goes to step 1.
- Dialog: phone sheet, centred dialog from 768; a long body wraps; reduced motion (no slide).
- Behaviour: Next, Back, a finished step in the Stepper, Skip tour, Got it, Close X and Escape all close and write the seen
  flag; the scrim does not close; focus starts on Next and stays inside; it returns to the opener.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?live=tutorial` (the real modal from a button):
1. **Opens** to step 1 of Buying with "1 of 4" and focus inside; Next / Back move and the Stepper agrees.
2. **Selling** shows 5 steps and starts at step 1; a finished step in the Stepper goes back to it.
3. **Got it** on the last step closes it and writes `ut_tutorial_seen=1`; Skip tour, Close and Escape do the same.
4. **The scrim does not close it**; Tab stays inside; focus returns to the opener.
5. **Seen flag**: with it set, the harness's "show on first visit" helper says it was seen; with storage blocked the dialog
   still works (nothing throws).

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-dribbble-onboarding-modal.png` (1440), `review/side-by-side-ref-02-dribbble-progress-bar-modal.png` (390); current captures at 390, 768, 1440 in `review/`. Read 2026-11-05.

- **ref-01 matches in intent:** a short white card over a dimmed ground, one idea per screen: a picture tile, a bold title, two lines of body, "Skip tour" quiet at the left and one solid action at the right, a close X at the top. Ours puts the glyph tile above the title, as the reference does with its illustration.
- **ref-01 deliberately differs:** the title is the dialog's ("How UniThrift works") and the step's name sits under the tile; no purple, no confetti shapes; the action is Next, then Got it, not a "take the tour" opener; Skip stays in view on every step.
- **ref-02 matches in intent:** a progress row on top of the dialog with finished steps checked and the current one marked, then Back (quiet) and the solid Continue at the bottom right.
- **ref-02 deliberately differs:** the shop's Stepper (rings and rule from 768, bars and "n of N" with the step name on a phone) in the shop's ink, no monitor or blue ground, no form fields; the rail drops its clipped labels from 768 because the card's title names the step; a phone gets a bottom sheet with the buttons as equal halves and Skip below.

Works (`qa/tests/works/shop/components-tutorial.works.spec.ts`, 4/4, no backend: the tour is static copy and the seen flag is localStorage): opens on Buying step 1 of 4 with focus on Next, Back disabled; Next, Back and a finished step in the Stepper move and agree; Selling has 5 steps and starts at step 1; Got it, Skip tour, Close and Escape each close it, write `ut_tutorial_seen=1` and return focus to the opener; the scrim does not close it and Tab stays inside; blocked storage throws nothing and the tour still works. The word "verified" never appears.
