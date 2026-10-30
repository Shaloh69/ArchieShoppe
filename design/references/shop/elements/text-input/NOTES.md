# shop/elements/text-input

Text, password, search, textarea

Status: 6 references saved, each opened and checked: design only, no page around it.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-text-field-anatomy.png (2048x600) | https://lh3.googleusercontent.com/X9POJ7yw_vGiALE8gBKfttJ_56zdy0ncjv5fYNyJVl1Y8SzdDbDA2VCVqWZDA0BYUfjgn3o1jfQ__CB1_3HLphvEi-u8Vex9Q1VZjqkR1HOG=s0 | Material Design 3 (Google), Text fields specs: anatomy figure, from m3.material.io/components/text-fields/specs | 2026-10-30 | yes, design only: the spec's own figure, an empty and a focused filled field with numbered callouts (container, leading icon, label, trailing icon, active indicator, caret, input text, supporting text) on the spec's lilac canvas, downloaded as the image file |
| ref-02-govuk-prefix-suffix-error.png (1920x615) | https://design-system.service.gov.uk/components/text-input/input-prefix-suffix-error/index.html | GOV.UK Design System (Government Digital Service), Text input: prefix and suffix with error example | 2026-10-30 | yes, design only: the example page's body, which holds only the example: the question, the red error message, a "£" prefix and "per item" suffix attached to a red-bordered input, the error bar on the left; white margin, no site chrome |
| ref-03-govuk-password-error.png (1920x570) | https://design-system.service.gov.uk/components/password-input/error/index.html | GOV.UK Design System (Government Digital Service), Password input: error example | 2026-10-30 | yes, design only: the example page's body: "Password" label, "Enter a password" error, the red-bordered field and its "Show" button, the error bar; white margin, no site chrome |
| ref-04-govuk-character-count.png (1920x1059) | https://design-system.service.gov.uk/components/character-count/default/index.html | GOV.UK Design System (Government Digital Service), Character count: default example | 2026-10-30 | yes, design only: the example page's body: the question, the hint, an empty textarea and "You have 200 characters remaining" under it; white margin, no site chrome |
| ref-05-radix-text-field-search.png (2190x192) | https://www.radix-ui.com/themes/docs/components/text-field | Radix Themes (WorkOS), TextField docs: opening example (search with a slot) | 2026-10-30 | yes, design only: the docs' live example box alone, one search field with a magnifier slot and "Search the docs…"; the box's own rounded border is the only frame |
| ref-06-radix-text-field-variants.png (2190x456) | https://www.radix-ui.com/themes/docs/components/text-field | Radix Themes (WorkOS), TextField docs: Variant example | 2026-10-30 | yes, design only: the docs' live example box alone, three fields (surface, classic, soft); only the box's own border around them |

Tried and not used: GOV.UK's error-message default example (a date input, not a text field, and
its form group clipped the inputs' bottom edge), and a first crop of the password example at a
1440 px viewport (the field stretched across the whole width); both deleted and re-taken at 640 px
with the example page's body as the crop.

## What the real app needs (measured 2026-10-31, the scrapped shop and the API)

- 23 inputs across login, register, sell, wallet, profile, listings, browse, history, item and
  refunds, all HeroUI `Input`/`Textarea` with a label above (`outside-top`) or beside.
- Amounts in pesos with a `₱` prefix: top-up (₱100 to ₱10,000, `manualTopUpService`), cashout, a
  listing's price. Today they are `type="number"`, which scrolls the value away on a mouse wheel.
- A password on login and register; the API's rule is 8+ characters (`authService.registerSchema`)
  and its 400 carries `errors: { password: [...] }` per field (`errorHandler.ts`); a taken email is a
  409 `Email already in use`.
- A search box in the nav and on browse; `GET /api/items?search=` matches title or description.
- A refund reason: 10 to 500 characters (`refundService`), today with a bare `12/500` under it.

## What we take

- ref-01 (M3 anatomy): **the parts and their order**: container, optional leading icon, label,
  input text, optional trailing icon, supporting text under the container, and that **focus is
  shown by the container's edge getting heavier and darker** (M3's active indicator goes 1 to 2 dp).
  Ours: the 1 px `paper-8` border becomes 2 px `paper-12` on focus, drawn as an inset shadow so the
  text never moves; the trailing slot holds the clear button (search) and the Show button
  (password), M3's callout 5.
- ref-02 (GOV.UK prefix, suffix, error): **the error message sits between the label and the
  field, in the danger colour and bold, and the field's border turns that colour**, so the message
  is read before the field and the eye goes from the red edge up to why. **Prefix and suffix are
  attached segments on a tinted ground, outside the value**: ours is `₱` in a `paper-3` segment
  joined to the field, never typed into it, `aria-hidden` (the label says "in pesos"). From the same
  component's guidance: amounts are `type="text"` with `inputmode="numeric"`, not `type="number"`.
- ref-03 (GOV.UK password): **a "Show" / "Hide" text button, not an eye icon**, labelled "Show
  password", announcing "Your password is visible" / "hidden" in a polite live region, keeping
  focus on the button, and **turning the password back to hidden when the form submits**, so the
  browser's password manager still sees a password field.
- ref-04 (GOV.UK character count): **the count as a sentence under the field**, "You have 488
  characters remaining", which becomes "You have 12 characters too many" in the danger colour
  **without a hard `maxlength`**, so pasted text is never silently cut; screen readers hear the
  count after typing pauses, not on every key.
- ref-05 (Radix search): **a search field is the same field with a magnifier slot inside the
  container on the left**, at the icon size the text uses, and placeholder text in a quieter step.
- ref-06 (Radix variants): **one border-on-surface field** (Radix `surface`): the paper-1 ground
  with the step-8 edge, the 3:1 boundary our palette was built for (WCAG 1.4.11).

## What we deliberately do not take

- ref-01: M3's floating label inside the container, the filled container and the bottom-only active
  indicator, its purple. A label that shrinks into the border is unreadable at 14 px on paper and
  vanishes from view in an autofilled field; ours is always above, the GOV.UK way.
- ref-02: GOV.UK's red bar down the left of the form group (it would take 15 px of a 358 px phone
  column, and the shop's error already has the border, the colour and an icon); its square 2 px black
  box and heavy GDS Transport type; the suffix in shop fields (no field needs one yet, the slot
  exists).
- ref-03: the Show button outside the field: ours sits in the field's trailing slot, so the field
  keeps one width in a phone column. GOV.UK's grey button styling.
- ref-04: the 200-character limit (ours comes from the API: 500 for a refund reason); a separate
  textarea look (ours is the same container as every field, taller).
- ref-05, ref-06: Radix's blue and lilac; the `classic` inset shadow and the `soft` tinted variant
  (one field look in the shop, not three); Radix's 32 px default height (ours matches the button).
- Placeholder text as a label, ever: a placeholder in the shop is an example ("e.g. Denim jacket").

## The element to build (shop only)

`client/shop/components/text-field/`, one container and four uses:

| Export | What | Notes |
|---|---|---|
| `Field` | the shell: label, hint, error message, the control, count | wires `htmlFor`, `aria-describedby` (hint, error, count) and `aria-invalid`; reused by select later |
| `TextField` | `<input>`: text, email, amount | `prefix`, `suffix`, `icon` (leading), `size`, `inputMode` |
| `PasswordField` | `<input type="password">` + Show/Hide | live region; back to hidden on the form's submit |
| `SearchField` | `<input type="search">` + magnifier + clear | `role="searchbox"`, `enterKeyHint="search"`, clear and Escape empty it and keep focus |
| `TextArea` | `<textarea>` + count | `rows` (default 3) grows with content up to `maxRows` (default 8); `maxChars` shows the count, no hard `maxlength` |

| Part | Value |
|---|---|
| Height | `sm` 36 / `md` 44 / `lg` 52, the button's sizes, so a field and a button in a row line up |
| Container | `paper-1` ground, 1 px `paper-8` border (3:1), `rounded-control` 10 px; text `type-body` `paper-12`; placeholder `paper-10` |
| Label | above, `type-body-sm` Figtree 600, `paper-12`; "(optional)" in `paper-11` when not required |
| Hint | under the label, `type-body-sm` `paper-11` |
| Error | under the hint, before the control: the `error` icon and the message, `type-body-sm` 600 `critical-11`, with a visually hidden "Error:"; the border 2 px `critical-9` |
| Count | under the control, `type-body-sm` `paper-11`; over the limit `critical-11` 600 |
| Hover | border `paper-10` (paper-9 could not be told from rest in the first captures) |
| Focus | 2 px `paper-12` edge (inset shadow), plus the button's 2 px ink ring at 2 px offset, one focus language. By click as well as by key: browsers match `:focus-visible` on a text field after a click, since typing follows; selected text is marigold `tag-4` with ink |
| Disabled | `paper-3` ground, `paper-6` border, `paper-9` text, no hover |
| Prefix / suffix | a `paper-3` segment, `paper-11` text, joined by a 1 px `paper-8` divider, `aria-hidden` |

Motion: border and shadow 120 ms (none under reduced motion); the clear button fades in 120 ms.
Nothing else moves: a field is not the place for flourish.

## Our states to design

- Each of the four, at sm / md / lg: empty with placeholder, filled, hover, focus (keyboard),
  error, disabled; with and without hint; optional.
- `TextField` with the `₱` prefix, with a leading icon.
- `PasswordField` hidden and shown.
- `SearchField` empty and with a value (clear visible).
- `TextArea` under the limit, at the limit, over it (count in danger, field in error).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

- Clicking a label focuses its control; each control's accessible name is its label and its
  accessible description is its hint, error and count, measured with Playwright's accessibility
  matchers.
- Heights 36 / 44 / 52 equal the button's at each size, measured side by side.
- Contrast in the browser: label, input text, hint, error and count at least 4.5:1 on paper-1 and
  paper-2; the border at least 3:1.
- Focus, by key or by click, shows the 2 px ink edge and the ring; the Show and clear buttons ring themselves, not the field.
- Amount: `inputmode="numeric"`, the `₱` is not in the value, a wheel over it does not change it.
- Password: Show reveals the text, the button reads Hide, focus stays on it, the live region
  says so; submitting the form turns it back to `type="password"`.
- Search: typing shows the clear button; clear and Escape empty it and keep focus in the field;
  Enter submits.
- Text area: the count updates as you type; over the limit it reads "too many", in danger, and the
  field is `aria-invalid`; nothing is cut off.
- **The real ones, against the local API and DB:**
  1. A register cell (name, email, password) posting to `POST /api/auth/register`: a 7-character
     password comes back as the API's 400 and its message shows under the password field, which is
     `aria-invalid` and focused; a valid one makes exactly one `User` row with that email; the same
     email again shows the API's 409 under the email field. The throwaway users are deleted after.
  2. A search cell posting the typed text to `GET /api/items?search=`: the count it shows equals
     the DB's count of items whose title or description contains the term.

## Reference comparison (review/side-by-side-*.png, read 2026-10-31)

- ref-01 (M3 anatomy): **matches its intent.** The same parts in the same order: container, leading
  icon (search, email), input text, trailing slot (clear, Show), supporting text under the
  container (our count), and focus as a heavier, darker edge (ours 1 to 2 px, paper-8 to ink, like
  M3's 1 to 2 dp indicator). **Differs on purpose:** the label sits above, not floating inside; one
  outlined container, not M3's filled one with a bottom indicator; ink, not purple.
- ref-02 (GOV.UK prefix and error): **matches.** The error message sits between the label and the
  field, bold, in the danger colour, and the field's edge turns that colour; `₱` is an attached,
  tinted segment outside the value, as GOV.UK's `£` is. **Differs:** no red bar down the form
  group (the border, colour and icon carry it in a narrow phone column); our 10 px corner and 1 px
  edge rather than GOV.UK's square 2 px black box; brick `critical`, not GOV.UK red; no suffix used.
- ref-03 (GOV.UK password): **matches.** A "Show" text button, not an eye, read as "Show password",
  turning to "Hide", announced, keeping focus, and back to hidden when the form is sent (proven by
  the works spec). **Differs:** the button sits inside the field's trailing slot, not beside it,
  so the field keeps one width; quiet text styling rather than GOV.UK's grey button.
- ref-04 (GOV.UK character count): **matches.** The count is a sentence under the field, "You have
  500 characters remaining", turning to "too many" in the danger colour with nothing cut off, and
  the screen reader hears it after a pause. **Differs:** the limit comes from the API (500 for a
  refund reason), the hint is the help line above, and the text area grows with its text rather
  than keeping a fixed height with a resize handle.
- ref-05 (Radix search): **matches.** Search is the same field with a magnifier inside on the left
  and a quieter placeholder; ours adds the clear button M3's anatomy places in the trailing slot.
  **Differs:** Radix's grey and blue; our search keeps a label (hidden where the place says it,
  the `labelHidden` nav case).
- ref-06 (Radix variants): **matches.** We took the first, `surface`: an edge on the page's own
  paper, and only that one, everywhere. **Differs:** no `classic` inset shadow and no `soft` tinted
  field; Radix's 32 px default gives way to the button's 36 / 44 / 52.
