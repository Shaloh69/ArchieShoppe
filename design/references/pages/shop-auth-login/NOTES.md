# pages/shop-auth-login

/auth/login

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-poshmark-login.png (1052x1306) | https://poshmark.com/login | Poshmark, log in card only (real product screen, cookie banner and footer left out) | 2026-11-05 | yes, design only: the login card alone: Log In title, Facebook / Google / Apple buttons, "or fill out with", username-or-email and password fields, Stay signed in, Forgot Password?, Login, Don't have an account? Sign Up |
| ref-02-depop-login.png (2880x1800) | https://www.depop.com/login/ | Depop, log in (real product screen) | 2026-11-05 | yes, design only: the product's own page, quiet: logo bar, mascot sticker, "Sign up or log in", Google / Apple buttons, "or", Continue with email |

## What the real app has

- Today (`review/before-*.png`): a centred 384 px column on a gradient: an emoji tile, "UniThrift / UCLM Student Marketplace", one card
  with "Sign in", Email, Password, Log in and "No account? Register"; failures were a toast only. No forgot link, no show/hide.
- Real data for the new pane: `GET /api/items/summary` (total), `GET /api/lockers` (EMPTY slots), `GET /api/config/platform-fee` (feePct).

## What we take

- ref-01 (Poshmark card): one raised sheet holding the whole task: title, the two fields, "Forgot ...?" under them, one dark
  primary, a hairline, then "Don't have an account? Sign Up". Ours keeps that order and adds Show/Hide and an error summary.
- ref-02 (Depop): the quiet bar with the wordmark only and a friendly mascot; ours puts the mascot (Tote, wave) in the second pane.

## What we deliberately do not take

- Social sign-in buttons (Facebook / Google / Apple) and "Stay signed in": the API has neither; we do not draw what does nothing.
- Poshmark's cookie banner and dark footer; Depop's single "Continue with email" step.

## Our states to design

Default; field errors after an empty or malformed submit (summary links focus the field); refused (one message, never which half
was wrong); busy (button loading); shelf pane loading / empty / failed (the form still works).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

`qa/tests/works/shop/pages-auth-login.works.spec.ts` 5/5 against the real API: real numbers in the shelf; empty and malformed
refused with 0 login requests and the summary link focuses the field; wrong password gives one message; a real account signs in
and lands on /browse or ?next=/wallet, an off-site ?next=//evil.example is ignored; Show/Hide; Forgot and Register links.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from one centred narrow card to a split page: a bar (wordmark, Browse the shop), the task pane (title, form,
  forgot, primary, switch) beside a shelf pane (mascot, welcome line, three live fact tiles, three promises); stacked on a phone.
- New content: the live shelf numbers (items listed, lockers free, the buyer service fee), the three promises (no meet-ups, wallet,
  "photographed on drop-off"), the Forgot-password entry, Show/Hide, an error summary.
- Reuses (gated template items): elements/button, elements/text-input, components/form-layout, sprites/mascot, loading/skeletons.

## Reference comparison verdict

Matches Poshmark's one-sheet order and Depop's calm bar + mascot; differs on purpose: no social buttons (not offered by the API),
a live shop pane instead of empty margins. Baselines at 390/768/1440 (populated, empty, error, loading, field errors, refused)
were read.
