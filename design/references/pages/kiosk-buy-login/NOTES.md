# pages/kiosk-buy-login

/buy/login (app/(rebuilt)/buy/login, `components/buy-login/`)

Status: built from the gated template and kiosk items in gate.json `reuses` (owner ruling 2026-11-04, one overall template); no
reference images of its own. components/screen-header carries its own checked references (USWDS step indicator, Ant Design
navigation steps); elements/text-input, components/form-layout and elements/qr-code theirs.

## What the real app has

- Today (`review/before-1080x1920.png`, captured 2026-11-06 before any code): the mascot over "BUY NOW / Buy Something Now",
  "Log in to browse and buy right here at the kiosk. What's this?", three step chips, a card with HeroUI Email and Password and
  a Cancel | Login pair. A refusal is a toast ("Login failed") with the API's raw message; a success is a toast too; a
  password under 6 characters gets "Provide valid credentials to continue."
- Real data: `POST /api/auth/login` (`{ email, password }` → the access token and a refresh cookie; 401 for a wrong pair, 429
  from the auth limiter). The kiosk keeps the token in memory only; `/welcome` and the idle guard end the session.
- Not built (flagged): the kiosk has no on-screen QWERTY keyboard (the gated keypad is the code alphabet only), so the fields
  rely on the PC's own touch keyboard, as today. A full on-screen keyboard would be a kiosk component of its own, with its
  own references and gate.

## What we take

- `components/screen-header`: the shop flow's header: Back to the code screen, Cancel to the start, the steps "Sign in / Pick /
  Pay / Open", "1 of 4 Sign in", the title and whose account it is.
- `components/form-layout`: one column, labels above, even rhythm, the form's own refusal above its fields (role alert).
- `elements/text-input`: the kiosk copy of the template's TextField and PasswordField (Show / Hide), with a `touch` size added
  (88 px, the kiosk target); each field's own error under its label in critical-11 with its glyph.
- `elements/button`: the ink primary with its pressed bevel, full width at 112 px.
- `elements/qr-code`: "New to UniThrift?" opens the shop's register page on the phone (md).
- `motion/screen-transitions`: Back to /buy is `back`, Cancel to /welcome `reset`, on to /buy/browse `forward`.
- `sprites/icon-set` and `theming/iconography`: browse, wallet, locker, person and error glyphs.
- `theming/palette`, `theming/typography`, `theming/spacing-radius-shadow`: touch scale (pages/kiosk-welcome NOTES), the raised
  form card, marigold discs on the "once in" list.

## What we deliberately do not take

- From today's screen: the mascot header and eyebrow, the chips, the Cancel | Login pair (Back and Cancel live in the header),
  the toasts, "What's this?" (Help is on the code screen).
- From form-layout: fieldsets with legends (two fields need no grouping).

## Our states to design

- Empty: both fields, Sign in enabled.
- Field errors: "Type the email of your UniThrift account." / "Type your password (6 characters or more)." under each label;
  nothing is sent.
- Refused: the form's own line above the fields: 401 "That email and password do not match an account.", 403, 429 "Too many
  tries. Wait a few minutes, then try again.", network or 5xx "Could not reach UniThrift just now. Try again."
- Busy: "Signing in…", fields and Sign in disabled.
- Always: what you can do once in, the sign-up QR, the shared-screen line (signed out when you finish or after 45 s, from the
  idle guard's own IDLE_MS + WARN_MS).

## Works check (CLAUDE.md §1.2)

`qa/tests/works/kiosk/pages-buy-login.works.spec.ts` on the real /buy/login against the local API and DB:
1. A real throwaway buyer signs in: exactly one POST /api/auth/login (200), /buy/browse, and the refresh cookie gives a token
   whose /api/auth/me is that buyer.
2. A wrong password: the 401 line in words, still on /buy/login, the email kept, no session made.
3. Empty and malformed fields: both field errors, and no request sent.
4. The sign-up QR's value ends in /auth/register; the shared-screen line says 45 seconds; Back opens /buy, Cancel /welcome.
5. The login answering 500: "Could not reach UniThrift just now. Try again."
Also `kiosk-buy-flow.spec.ts`, `kiosk-visual.spec.ts` (the deep buy flow) and `pages-welcome.works.spec.ts` sign in here.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-1080x1920.png`.
- Layout change: from a centred mascot hero with chips and one card (fields + Cancel | Login) to the flow's task header with Back
  and Cancel and a four-step tracker, a form card with the refusal on it and one full-width Sign in, then two cards side by side
  (what you can do once in; sign up by QR) and the shared-screen line at the foot.
- New content: what signing in lets you do here; a QR to sign up on your phone; the shared-screen promise with the real timeout;
  refusals in words per cause (wrong pair, blocked, too many tries, no connection) and per field.
- Evidence: `review/before-after-1080x1920.png` side by side, read, verdict below.

## Reference comparison

Verdict (2026-11-07, `review/before-after-1080x1920.png` and the four state baselines read): the centred mascot card with chips and a
Cancel | Login pair is gone; the screen-header references' task header (Back, Cancel, "1 of 4 Sign in") leads, the form is one
raised card in form-layout's one-column rhythm with the refusal on the form, and two new cards (what you can do once in; sign up
by QR) plus the shared-screen line fill what was empty space. Differs on purpose from form-layout: no fieldset legends.
