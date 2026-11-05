# pages/shop-auth-register

/auth/register

Status: built from the sign-in family's references (owner, 2026-11-05: "use whatever Reference we already have"); no separate
references of its own. Cites: `pages/shop-auth-login/` (ref-01 Poshmark log-in card, ref-02 Depop sign-up-or-log-in, both viewed and
checked there) and the gated template items listed in gate.json `reuses`.

## What the real app has

- Today (`review/before-*.png`): the centred narrow card on a gradient: emoji tile, "Create account", Full name, Email, Password with a
  three-bar strength meter, Confirm, a Buyer / Seller role choice, toasts for every error, a redirect to /auth/login on success.
- API: `POST /api/auth/register` `{ fullName (2-100), email, password (8+), role BUYER|SELLER }` -> 201 `{ user }`; 409 "Email already in use".

## What we take

- `pages/shop-auth-login` (same follow-up for the whole family): the AuthShell (bar + task pane beside the live shelf pane with
  the mascot), field checks before anything is sent, one error summary whose links focus the field, Show / Hide; through it,
  Poshmark's card (one raised sheet, title first, one dark primary, the switch to the other page under a hairline).
- `elements/button`: the dark primary "Create account", its busy state, the quiet "Log in" link-button.
- `elements/text-input`: Full name, Email, Password and Confirm, with their hint and error lines.
- `elements/checkbox-radio-switch`: the Buyer / Seller choice as two RadioGroup cards.
- `components/form-layout`: the field rhythm and the error summary at the top of the form.

## What we deliberately do not take

- Social sign-up buttons (the API offers none), a marketing opt-in, a redirect away on success.

## Our states to design

Default; field errors (empty, short password, mismatch); email taken (409, said on the email field and in the summary); busy; created
(says the account exists and offers Log in, carrying ?next=); shelf pane loading / failed.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/shop/pages-auth-register.works.spec.ts` 2/2 against the real API and DB: bad entries make 0 register requests and the
strength line follows the password; a real registration writes the `users` row with the chosen role (SELLER), a hashed password,
the created state offers Log in, the new account logs in through the API; registering the same email again is refused with the 409
copy and leaves one row.

## Rebuilt, not restyled (CLAUDE.md §1.2)

- Before: `review/before-390x844.png`, `before-768x1024.png`, `before-1440x900.png`.
- Layout change: from one centred narrow card with a toast-only error path to the split AuthShell page; role is two cards with a
  sentence each (RadioGroup cards) instead of two emoji tiles; success is a state of the page, not a redirect.
- New content: the live shelf (items listed, lockers free, buyer fee), the three promises, a strength word beside the meter,
  a seller / buyer explanation, the 409 said at the field, the created state with the entered email.

## Reference comparison verdict

Follows Poshmark's single-sheet order and Depop's calm frame via the login page; differs on purpose: no social buttons, a live shop
pane. Baselines at 390 / 768 / 1440 (default, field errors, taken, created) were read.
