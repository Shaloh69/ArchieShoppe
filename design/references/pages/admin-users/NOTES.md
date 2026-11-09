# pages/admin-users

/users, REBUILT by the owner's request (2026-11-10, with a screenshot of the page and its "User detail" drawer: "do the same but
add a deactivate account and a reason for deactivation and reactivation"). Lifted out of "kept as it is" with /lockers (E8.2):
`docs/decisions/admin-lockers-revamp.md`, Phase 5E E8.3.

Status: built from the template (CLAUDE.md §1 rule 2a), gate.json `reuses`; no reference images of its own. It is /lockers'
structure (list + inline panel in sections) with the rentals page's raised rows. Admin's shell around it is unchanged.

## What the real app has

- `GET /api/users/admin/all?limit=200` (now with `deactivatedAt` per row), `GET /api/users/admin/:id` (now with
  `deactivationReason`, `statusChanges` with the admin, `open`: open orders, listings on sale, wallet), `PATCH /api/users/admin/:id`
  (role, isVerified), NEW `POST /api/users/admin/:id/deactivate|reactivate {reason}`. API-tested in
  `qa/tests/api-audit/account-deactivation.spec.ts`.

## Before (review/before-*.png, taken before the route was switched)

A HeroUI table (id, name, email, role, verified chip, wallet, joined, View), three selects, and a drawer with a grey text box,
"Verify account" and an unlabelled "Toggle role". No deactivation.

## Rebuilt, not restyled

Layout change (see Before above):

- **No table, no drawer.** Accounts as raised rows (initials, name, status pill, email, role, wallet, joined), a SearchField and
  two SegmentedControls (status with counts: Everyone / Not verified / Deactivated; role), and the selected account's panel inline
  (beside at 1440, below at 390/768), linkable by `?user=`.
- **The panel in sections:** Identity (email, id, joined, wallet), Verification (Verify account), Role (explicit "Make seller" /
  "Make buyer"; admins not changed here), Account status (active, or deactivated with when, by whom, the reason and what the
  policy keeps; **Deactivate account** is the danger button on an active account; on a deactivated one Reactivate (secondary)
  and **Delete account** (danger, owner 2026-11-10: a reason AND the email typed, the guards listed with this account's numbers);
  a deleted account says what was erased and kept), Status
  history (every change with its reason and admin), Activity (recent listings, purchases).

New content: Deactivation, reactivation and complete deletion with reasons, the status history, what stays open at deactivation (listings hidden, orders
finishing, wallet kept), the Deactivated filter with counts, the account id, recent activity.

## What we take

- `pages/admin-lockers` (gated with this session's batch): the panel, its sections and fact lists, the URL selection, the hint
  when nothing is picked. `pages/admin-subscriptions` / `pages/admin-openings`: head, raised rows, filters.
- `elements/status-pill` (new `account` kind, both copies: Verified / Not verified / On hold / Deactivated), `components/modal`
  (FormDialog with `elements/text-input`'s TextArea and its error), SearchField, `components/tabs-segmented` (SegmentedControl for
  the status and role filters), `elements/button` (danger only for Deactivate and Delete), `components/state-block`,
  `loading/skeletons`, `theming/palette` (the critical scale on the deactivated block), `theming/typography`,
  `theming/spacing-radius-shadow` (raised rows and panel), `theming/iconography` (account, success, cancelled, error, sell).

## What we deliberately do not take

- The old table: rows read on a phone, the table did not (it scrolled sideways at 390).
- Changing an admin's role here (the old Toggle role could not either; it is a separate, rarer decision).

## Our states to design

Loading; failed; no account picked; filtered empty; an unverified buyer; a seller; a deactivated account (reason, history);
the deactivate dialog (with the policy's counts) and its reason error; the reactivate dialog; the panel loading.

## Works check (CLAUDE.md §1.2)

`qa/tests/works/admin/pages-users.works.spec.ts` (real API and DB): pick an account (URL, panel); verify writes isVerified;
Make seller / Make buyer write the role; Deactivate needs a reason (error shown), then the DB has deactivatedAt + reason + a
DEACTIVATE change, the row shows Deactivated and the filter finds it, the user's own sign-in is refused; Reactivate needs a reason,
then sign-in works and the history lists both reasons; Delete is only on a deactivated account, refuses a wrong email, then removes an account with no history; keyboard order; no admin session, no page. Shop: the sign-in notice
(`qa/tests/works/shop/...`, the real API's ACCOUNT_DEACTIVATED).

## Reference comparison

Read 2026-11-10: `review/before-after-*.png` and the 27 baselines (9 states x 390/768/1440, each with its reduced-motion twin)
against pages/admin-lockers (this session's), pages/admin-subscriptions and pages/admin-openings.

- Matches the template's intent: /lockers' list + inline panel and its sectioned panel (fact lists, muted lines, actions under
  the text), the rentals page's raised rows (initials in the plate's place), SegmentedControl filters, status pills with icon +
  words, FormDialog with TextArea and field errors, StateBlock and skeleton rows.
- Differs on purpose: the counts sit in the line above the list, not in the filter labels (at 390 the labels with counts did not
  fit); Delete account appears only on a deactivated account; the deactivated block is tinted with the critical scale as the
  state-block error is.
- Before/after: the HeroUI table, three selects and the two-button drawer do not survive; new content: deactivation,
  reactivation and deletion with reasons, the status history, what stays open, the deleted filter, the account id, activity.
