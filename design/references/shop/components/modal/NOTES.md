# shop/components/modal

Confirm / form modal

Status: 6 references saved, built, works 4/4.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-basic-and-full-screen.png (2049x1244) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm8sfc7pz-02.png?alt=media | Material Design 3 (Google), Dialogs guidelines: "Diagram of basic and full-screen dialogs" | 2026-11-01 | yes, design only: M3's figure on its lilac canvas, two phones: (1) a basic dialog centred over a grey scrim, title, two lines of text, two text buttons at the bottom right; (2) a full-screen dialog, a close X, the title and "Save" in one header row, then outlined form fields |
| ref-02-m3-confirm-over-content.png (1005x1004) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm8sfcqhr-03_do.png?alt=media | Material Design 3 (Google), Dialogs guidelines: "Dialog in front of app content" (the "do") | 2026-11-01 | yes, design only: a crop of a photo app under a scrim, the dialog "Delete selected images?" with a consequence sentence and Cancel / Delete at the bottom right |
| ref-03-apple-alert-iphone.png (536x1162) | https://developer.apple.com/tutorials/images/com.apple.HIG/alert-ios@2x.png | Apple Human Interface Guidelines, Alerts: an alert in the middle of the screen on iPhone | 2026-11-01 | yes, design only: one iPhone screen (its status bar is the device's), a dimmed blank screen, the alert: title, one line, Secondary (grey) and Primary (blue) as two equal capsules side by side |
| ref-04-apple-sheet-medium.png (536x1162) | https://developer.apple.com/tutorials/images/com.apple.HIG/sheets-medium-detent@2x.png | Apple Human Interface Guidelines, Sheets: medium detent on iPhone | 2026-11-01 | yes, design only: one iPhone screen, a dimmed blank screen, a sheet rising from the bottom over half the height, large top corners, a grabber, a round close X at its top left |
| ref-05-fluent-alert.png (1536x440) | https://fluent2websitecdn.azureedge.net/cdn/dialog3.CGOJ6Sum.webp (converted to PNG) | Fluent 2 (Microsoft), Dialog usage: "Dialog alert" | 2026-11-01 | yes, design only: a white dialog on a grey scrim, "This file already exists", Cancel at the left, Keep both (filled) and Replace at the right |
| ref-06-fluent-form-scrolling.png (1536x840) | https://fluent2websitecdn.azureedge.net/cdn/dialog6.yb4-T_Vj.webp (converted to PNG) | Fluent 2 (Microsoft), Dialog usage: "Dialog scrolling" | 2026-11-01 | yes, design only: a white dialog on a light canvas, "Add contact" fixed at the top, Full name / Phone number / Email fields scrolling under it (a scrollbar), Add (filled) and Cancel fixed at the bottom |

Ruled out while choosing (2026-11-01): M3's anatomy figure (`m8sfhos4-07`: numbered redline callouts
around the dialog), M3's "basic dialog in isolation" (`m8sf9qay-01`, the same dialog as ref-01 without
the phone), Apple's sheet button placements (`sheets-buttons-placement-*`, 536x580, under 1000 px),
Apple's macOS Notes sheet (a whole Mac window with the app around it), Fluent's "Dialog modal"
(`dialog1`, 728x640, under 1000 px) and its layout figure (`dialog7`, numbered callouts). GOV.UK has
no modal component (it asks for a page instead). Our scrapped `ConfirmModal` (HeroUI, a tone icon in
a ringed circle, a coloured top stripe) never counts.

## What the real app needs (measured 2026-11-01: the code, the API, the local DB)

- **Confirms the shop asks today**: buying an item (`POST /api/orders {itemId}`: claims the item and
  debits the wallet in one transaction; 400 "Item is not available", 400 for too little balance, 409
  "Someone else just bought this item"), becoming a seller (`PATCH /api/users/me/role`). Both move
  money or a role: neither may happen without the press, and a refusal must be readable where it
  happened.
- **Forms in a modal today**: editing the profile (`PATCH /api/users/me` `{fullName?, newPassword?}`:
  fullName 2-100 characters, newPassword at least 8; 400 `{message, errors}` otherwise), rating a
  seller (`POST /api/reviews`, the rating input from shop/elements/rating-stars).
- The API answers errors as `{ message }`; the shop's `apiFetch` throws an Error with that message and
  `status` (0 for a timeout or no connection).

## What we take

- ref-03 (Apple alert) and ref-02 (M3 confirm): **a confirm is a short card in the middle of the
  screen over a dimmed page: a title that is the question, one consequence sentence, two actions.**
  Ours: title in the title face asking the question ("Buy this item?"), the consequence under it,
  anything that must be read before pressing (the price breakdown) between them and the actions.
- ref-03 (Apple alert): **on a phone the two actions are equal halves side by side, the safe one at
  the left**. Ours below 768: Cancel (secondary) left, the action (primary, or danger) right, each
  half the width, 44 px tall.
- ref-02 / ref-05 (M3, Fluent alert): **from tablet width the actions sit at the bottom right at
  their own width**, and **an alert is not dismissed by clicking outside it**: it waits for an answer.
  Ours from 768: right-aligned, Cancel then the action; the scrim never closes the modal (Escape,
  Cancel and the close button do), so a stray click never loses a typed form or answers a money
  question.
- ref-01 (M3 full-screen dialog) and ref-04 (Apple sheet): **a form on a phone takes the screen from
  the bottom, with a close X at the top left beside the title**. Ours below 768: the form modal is a
  bottom sheet (top corners `radius-sheet`, up to 92 % of the height), header row X + title; we keep
  the X and drop the grabber (nothing drags).
- ref-06 (Fluent scrolling dialog): **a long form scrolls between a fixed title and fixed actions**.
  Ours: header and footer stay, the body scrolls; a rule appears under the header and above the
  footer only while there is more to scroll.

## What we deliberately do not take

- ref-01/02: M3's lilac surface and purple text buttons (our actions are the gated shop buttons, ink
  primary, the safe one secondary); M3's "Save" in the header of the full-screen dialog (on a phone
  the submit sits at the bottom, under the thumb and after the fields, in reading order).
- ref-03/04: Liquid Glass and Apple blue; the sheet's grabber and detents (no drag on the web here);
  Apple's round grey close button fill (ours is the shop's IconButton).
- ref-05/06: Fluent's blue, its primary-first order (the shop puts the safe action first, as M3 and
  Apple do), its square-ish 8 px corners (ours `radius-panel`).
- Today's `ConfirmModal`: the coloured tone stripe and the ringed tone icon; HeroUI's modal.

## The component to build (shop only)

`client/shop/components/modal/` (`modal.tsx`, `modal.css`).

| Export | What | Notes |
|---|---|---|
| `Modal` | the behaviour | native `<dialog>` + `showModal()` (top layer, the page inert), Escape closes unless busy, Tab and Shift+Tab wrap inside, focus returns to the opener, the page does not scroll behind it; `placement="inline"` draws it in place for the harness |
| `ConfirmDialog` | a question with one action | `title`, children (the consequence), `confirmLabel`, `tone` default or danger, `onConfirm` (a promise): busy while it runs, closes on success, shows the refusal inside on failure and stays open; first focus on Cancel |
| `FormDialog` | a form in a modal | `title`, `description?`, fields as children, `submitLabel`, `onSubmit` (a promise; throw a `FormError` with field errors to mark fields): same busy / error rules; a bottom sheet below 768, a centred dialog from 768; first focus on the first field |
| `modalErrorMessage(e)` | an API error in words | `status 0`: "No connection. Nothing was changed; try again."; otherwise the API's message |

## Our states to design

- Confirm: default tone, danger tone; busy (the action shows its spinner, both disabled, Escape does
  nothing); refused (the API's message in a notice inside, the action pressable again); a long
  consequence with a price breakdown.
- Form: empty, filled, a field refused by the form, a field refused by the API, a whole-form refusal
  (no connection), submitting, long enough to scroll (rules shown).
- Each width: a phone (confirm a centred card with halves; form a bottom sheet), 768 and 1440 (both a
  centred dialog, actions at the right).
- The close button: rest, hover, focus-visible, active (shop/elements IconButton).
- Reduced motion: no slide or scale on open, only the scrim and panel appearing.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cells (`/harness/components/modal?live=buy&item=<id>` and `?live=profile`),
against the real API and DB:
1. **Cancel, Escape and the scrim write nothing**: a funded buyer opens "Buy" on a seller's live item;
   first focus is Cancel; Tab and Shift+Tab stay inside the dialog; Escape closes it and focus is back
   on the Buy button; Cancel the same; a click on the scrim leaves it open. No order row, the balance
   unchanged (API and DB), the item still ACTIVE.
2. **Confirm performs the purchase**: Pay → one order row for this buyer and item, the item PENDING,
   the balance down by the order's amount (API = DB), the dialog closed, focus on the trigger, the
   order id shown. While the request runs (held by the test) the buttons are disabled and Escape does
   nothing.
3. **A refusal stays readable**: a buyer with ₱0 presses Pay: the API's message inside the dialog
   (`role="alert"`), still open, no order row, the item still ACTIVE; Cancel closes it.
4. **The form writes the real row**: a buyer opens "Edit profile": the name field is focused and holds
   the stored name; an empty name and a 5-character password are refused by the form with zero
   requests; typing a new name then Escape writes nothing and re-opening shows the stored name again;
   a new name + new password saved → `users.fullName` in the DB and `GET /api/auth/me` both say it,
   login with the new password 200, the old one 401; the modal closed and focus on its trigger.
5. **A failed save keeps the input**: the request cut (no connection) → the notice inside, the typed
   name still there, the DB unchanged.
6. Keyboard order inside the form: close, Full name, New password, Show, Cancel, Save changes, then
   back to close.

## Reference comparison (review/side-by-side-*.png, read 2026-11-01)

`gate.json` `compareAt` puts the phone references (ref-01 to 04) beside the 390 capture and Fluent's
desktop figures (ref-05, 06) beside 1440. The top-layer captures (`open-confirm`, `open-form` in the
baselines) were read at every width too.

- ref-01 (M3 basic and full-screen): **matches its intent.** The confirm is a short card over a scrim;
  the phone form takes the screen with a close X beside the title and the fields stacked under it.
  **Differs on purpose:** the form is a bottom sheet up to 92 % of the height, not full-screen, so the
  page stays visible above it; the submit is at the bottom, not "Save" in the header; ink, not lilac.
- ref-02 (M3 confirm over content): **matches.** A question as the title, the consequence, the
  actions under it; the page dimmed behind. **Differs:** filled shop buttons rather than text buttons,
  and a price breakdown between the consequence and the actions because the press moves money.
- ref-03 (Apple alert): **matches.** On a phone the two actions are equal halves, the safe one at the
  left, 44 px tall. **Differs:** left-aligned title and text (a price breakdown reads better aligned),
  no Liquid Glass, ink not blue.
- ref-04 (Apple sheet, medium detent): **matches.** The phone form rises from the bottom with large
  top corners (`radius-sheet`, 28 px) and a close X at the top left. **Differs:** no grabber and no
  detents (nothing drags); the title sits beside the X.
- ref-05 (Fluent alert): **matches.** From 768 the actions sit at the right at their own width; the
  scrim does not dismiss it. **Differs:** Cancel first (M3 and Apple order), `radius-panel` corners,
  no blue.
- ref-06 (Fluent scrolling form): **matches.** "Rate your seller" scrolls between a fixed head and
  fixed actions; the rule above the actions shows only while more is below. **Differs:** a close X in
  the head (Fluent's has none here), submit last.

## Findings while building (2026-11-01)

- The harness's preview frames first carried `role="dialog"`: four "Buy this item?" dialogs in the
  accessibility tree while the real one was open. They are `role="group"` now; only the top-layer
  `<dialog>` is a dialog.
- React 18 does not pass `ref` through the shop's `Button`, so first focus is found inside the dialog
  (`[data-modal-cancel]`, the first field) rather than by a ref.
- The first baseline run failed every 390 and 768 test at once (the page compiling under parallel
  load); each passed alone and the re-run was clean.
