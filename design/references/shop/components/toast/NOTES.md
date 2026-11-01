# shop/components/toast

Toasts

Status: 4 references saved and checked; built; works 5/5; gating.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-fluent-toast-intents.png (3136x1680) | https://fluent2websitecdn.azureedge.net/cdn/d35acb67212d75fb9ad5e55f4e21fe5212ee2cff.380H4xql.png | Fluent 2 (Microsoft), Toast usage: four one-line toasts by intent | 2026-11-01 | yes, design only: four white toasts stacked on a light canvas: success "Zoomed to 110%" with a close X, error "File deleted" with Undo, a download glyph "Report downloaded" with Open, warning "Permissions restricted" with View |
| ref-02-fluent-toast-title-action.png (1536x520) | https://fluent2websitecdn.azureedge.net/cdn/ed48766c8b71206535df625758e294ebeab5d270.D_nUxaqP.png | Fluent 2 (Microsoft), Toast usage: title, detail and an action | 2026-11-01 | yes, design only: one white toast: a success glyph, "Mona shared a file in OneDrive" bold, "Contoso Project Report.pptx" under it, "Open app" link, close X at the top right |
| ref-03-m3-snackbar-undo.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Fm6a9y0k8-2.png?alt=media | Material Design 3 (Google), Snackbar guidelines: "Email archived" with Undo | 2026-11-01 | yes, design only: M3's figure, the bottom of a phone: a dark snackbar "Email archived" with "Undo" sitting just above the navigation bar |
| ref-04-m3-snackbar-retry.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flwow95bc-2.png?alt=media | Material Design 3 (Google), Snackbar overview: "Can't send photo" with Retry | 2026-11-01 | yes, design only: M3's figure, the bottom of a phone over a photo grid: a dark snackbar "Can't send photo. Retry in 5 seconds." with "Retry" |

Ruled out while choosing (2026-11-01): Fluent's progress toasts (uploading / downloading / system
updating: the shop has no long-running uploads to report this way), Fluent's in-page placements
(`b28e4c4b`, `c783d4a3`: 728 px, under 1000), M3's snackbar anatomy (`lwoy0ibw-6`: numbered callouts),
M3's "All changes saved" figure (a search bar mock around it) and its dialog figure (not a snackbar).
Today's toasts (HeroUI `addToast`, flat colour fills, a timeout bar) never count.

## What the real app needs (measured 2026-11-01: the code, the API, the local DB)

- **Today**: `client/shop/lib/unithrift-toast.ts` (`notifySuccess`, `notifyError`, `notifyInfo` over
  HeroUI's `addToast`, a title and an optional description, 4 s / 6 s with a timeout bar), called
  from browse, history, item, listings, profile, refunds/new, sell, wallet, login, register,
  become-seller-banner, manual-top-up and shell-nav. Every call is a result of something the person
  just did: saved / unsaved an item, a purchase, a listing published, a top-up request sent, a
  refund requested, a sign-in failed. None offers an action; none can be undone from the toast.
- **What could be undone or retried, for real**: saving an item. `POST /api/wishlist/:itemId`
  toggles (`{ saved }`, 404 "Item not found" for an unknown item, 401 signed out) and
  `DELETE /api/wishlist/:itemId` removes, idempotently. A save is the shop's one reversible
  one-press action, so "Saved · Undo" is the real case of ref-03; a failed request is the real case
  of ref-04 ("Retry").
- Errors come from `apiFetch` as an Error with the API's `message` and `status` (0 for no
  connection): the same words as the modal (`modalErrorMessage`).
- The pages are not rebuilt yet: they keep calling `unithrift-toast.ts` (HeroUI) until each one is
  rebuilt on this component, as with the modal and the nav.

## What we take

- ref-01 (Fluent intents): **a light card with a coloured status glyph at the left, one line of text,
  and at most one action or a close at the right.** Ours: the paper card (`paper-1`,
  `shadow-overlay`, `radius-card`) with the shop's status glyphs from the icon map (success, error,
  warning, info) in the palette's step 11 of positive, critical, caution and notice. The text is
  ink, never the tone colour.
- ref-02 (Fluent title + detail + action): **a bold title, a detail line under it, the action under
  the text, the close at the top right.** Ours: a title (body-sm, semibold) and an optional detail
  (body-sm, paper-11, e.g. the item's name); with a detail the action moves under the text, without
  one it sits at the right on the title's line (ref-01). The close X is always there (a toast with an
  action must still be dismissable without taking the action).
- ref-03 (M3 "Email archived · Undo"): **on a phone the toast is as wide as the content column and
  sits just above the bottom navigation, not over it.** Ours below 768: 16 px gutters, 8 px above
  the shop's tab bar (when the page has one), above the safe area otherwise.
- ref-04 (M3 "Can't send photo · Retry"): **a failure says what failed and offers the retry
  in the toast.** Ours: an error toast whose action re-runs the request.
- From 768: bottom right, 24 px in, 360 px wide (Fluent's placement); several stack upward, newest at
  the bottom, at most three (the oldest goes first).

## What we deliberately do not take

- ref-01/02: Fluent's blue link actions (ours are the shop's ghost button, ink, with its state
  layer); the download / progress toasts (nothing in the shop runs long enough).
- ref-03/04: M3's inverse dark snackbar and its lilac action: the shop's surfaces are paper, and a
  dark slab reads as an error on this palette; we keep M3's placement only.
- Today's toast: HeroUI's flat colour fills, the countdown bar (a moving bar is noise; time is not
  something to watch), the 4 s timeout for everything.

## The component to build (shop only)

`client/shop/components/toast/` (`toast.tsx`, `toast.css`).

| Export | What | Notes |
|---|---|---|
| `showToast(t)` | queue a toast from anywhere (no hook), returns its id | `{ tone: success / error / warning / info, title, detail?, action?: { label, run }, duration? }` |
| `dismissToast(id)` | remove one | |
| `Toaster` | the region, mounted once per layout | bottom (phone, above the tab bar) / bottom right (768+); a hidden polite and a hidden assertive live region read the text out |
| `Toast` | one card | `placement="inline"` draws it in place for the harness; `preview` freezes busy / failed |
| `toastErrorMessage(e)` | an API error in words | the modal's `modalErrorMessage` |

Rules:
- Time: 5 s; 8 s with an action or for an error (WCAG 2.2.1: long enough to reach it). The timer
  pauses while the pointer is over the region or focus is inside it, and while the tab is hidden.
- The action runs once: the button shows its spinner, the close is disabled; on success the toast
  goes (the caller may show the result as a new toast); on failure the toast turns into an error
  that says why, the action becomes "Retry".
- Focus is never moved to a toast. Escape inside a toast closes it; when a toast that holds focus
  goes, focus returns to what had it when the toast was shown.
- Read out: success / info / warning politely (`role="status"`), errors assertively
  (`role="alert"`), each once, from live regions that exist before the text arrives.

## Our states to design

- Tones: success, error, warning, info; title only; title + detail; with an action (beside the title,
  or under the detail); a long title wrapping to two lines.
- The action: rest, busy (spinner, close disabled), failed (turned into an error with Retry).
- The close button and the action button: rest, hover, focus-visible, active.
- The region: one toast and a stack of three, at 390 (above the tab bar), 768 and 1440 (bottom
  right).
- Reduced motion: no slide, only a fade.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/toast?live=save&item=<id>`), against the real API
and DB:
1. **Save → "Saved" toast → Undo really unsaves**: a buyer presses Save on a seller's live item: one
   `wishlist` row (DB) and `GET /api/wishlist` lists it; a "Saved" toast with the item's title, read
   out by the polite region; Undo calls `DELETE /api/wishlist/:id` once; the row is gone, the toast
   gone, a "Removed from Saved" toast follows, and focus is back on the Save button.
2. **The close writes nothing**: Save, then the close X: the row stays (DB and API).
3. **A failed Undo stays readable and Retry works**: Save, cut the network for the DELETE: the
   toast turns into an error saying there is no connection, read out by the assertive region, the
   row still there; network back, Retry: the row is gone.
4. **A refused save is an error toast**: an item id that does not exist: the API's "Item not found"
   in an error toast, no row; signed out: the API's refusal, no row.
5. **Time**: a toast without an action is gone after its time; with the pointer over it, it stays;
   with focus inside it, it stays; Escape inside it closes it.
6. Keyboard: Tab from the Save button reaches the toast's action, then its close.

## Reference comparison (review/side-by-side-*.png, read 2026-11-01)

`gate.json` `compareAt` puts Fluent's figures (ref-01, 02) beside the 1440 capture and M3's phone
figures (ref-03, 04) beside 390. The live stack (`stack` baselines: three toasts in the region, the
tab bar mounted) was read at every width too.

- ref-01 (Fluent intents): **matches its intent.** A light card per toast, the status glyph at the
  left in the tone's colour, the words in ink, one action or the close at the right. **Differs on
  purpose:** paper not white, `radius-card` corners rather than Fluent's 4 px, the action is the
  shop's ink ghost button rather than a blue link, and the close is always there beside an action.
- ref-02 (Fluent title + detail + action): **matches.** Bold title, the detail under it, the action
  under the text lined up with the title, the close at the top right. **Differs:** the action is
  ink, not blue; the glyph sits on the title's line, as Fluent's does.
- ref-03 (M3 "Email archived · Undo"): **matches the placement.** On a phone the stack spans the
  column with 16 px gutters and sits 8 px above the bottom tab bar, never over it. **Differs:** a
  paper card with a glyph and a close, not M3's dark inverse slab with a lilac action.
- ref-04 (M3 "Can't send photo · Retry"): **matches.** A failure says what failed and offers Retry
  in the toast ("Couldn't save · No connection… · Retry", and an Undo that failed turns into one).
  **Differs:** the reason is on a detail line under the title, and the tone glyph marks it an error.

## Findings while building (2026-11-01)

- `useSyncExternalStore`'s server snapshot returned a new `[]` each call: React warns of an
  infinite loop (Next's dev overlay showed "1 Issue"). It returns one constant empty list now.
- A fixed tab bar in the harness drew mid-page in the full-page 390 capture; the harness mounts it
  only with the stack, so the stack shot shows the real placement and the page shot stays clean.
- Pages still call `lib/unithrift-toast.ts` (HeroUI) until each one is rebuilt on `showToast`.

