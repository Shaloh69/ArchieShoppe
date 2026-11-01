# shop/components/form-layout

Form sections

Status: 3 references saved and checked; NOTES written; to build.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-m3-contact-form.png (1352x600) | https://firebasestorage.googleapis.com/v0/b/design-spec/o/projects%2Fgoogle-material-3%2Fimages%2Flx31ssyn-1.png?alt=media | Material Design 3 (Google), Text fields guidelines: a contact form, fields grouped by leading icons | 2026-11-01 | yes, design only: M3 phone mock cropped to the form: outlined fields (First name, Last name; Phone focused with a clear X; Address) grouped by a leading glyph per group, the second name field sharing the person glyph |
| ref-02-fluent-required-fields.webp (1536x840) | https://fluent2.microsoft.design/_image?href=https%3A%2F%2Ffluent2websitecdn.azureedge.net%2Fcdn%2Ffield4.CIOfr60l.webp&w=1536&h=840&f=webp | Fluent 2 (Microsoft), Field usage: required entries | 2026-11-01 | yes, design only: Fluent 2 figure: four stacked fields, label above each, red asterisks on the required ones, Email focused (bottom accent), Phone number optional |
| ref-03-govuk-address-fieldset.png (1840x910) | https://design-system.service.gov.uk/components/fieldset/address-group/index.html | GOV.UK Design System, Fieldset: address group | 2026-11-01 | yes, design only: GOV.UK address fieldset cropped by selector: the question as the legend heading, four labelled fields, "(optional)" in a label, widths that fit the answer (postcode short) |

Ruled out while choosing (2026-11-01): M3's filled vs outlined field figure (one field, the
text-input element's job), M3's focused/unfocused app screen (two fields); Fluent's validation,
disabled, alignment and helper-text figures (one field each: elements, not a form's layout).

## What the real app needs (measured 2026-11-01: the code and the API)

- The shop's forms: register (`fullName`, `email`, `password` min 8, `role`), sell (photo, `title`
  3-200, `description` 10-2000, `category`, `condition`, `price` > 0 up to 100000, plan), the
  refund request (order, reason), the profile (`PATCH /api/users/me`: `fullName`, `newPassword`,
  `avatarUrl`). Each today lays its fields out by hand, with HeroUI inputs.
- Long forms need **sections** (sell: the item, its price, its locker); every form needs one place
  for the **actions** and one place for **errors the API returns**.
- The gated elements already draw a field (label, hint, error, "(optional)"): this component only
  lays them out and says what went wrong across the whole form.

## What we take

- ref-03 (GOV.UK address fieldset): **a group of fields is a fieldset whose legend is the question,
  and each field is as wide as its answer.** Ours: `FormSection` (fieldset, the legend as a
  title-3 heading, an optional hint); `width` on a field slot (`short` 8 ch: a price, a code;
  `medium` 20 ch: a phone; `full`), so the box hints how much to type.
- ref-02 (Fluent required fields): **labels above, one column, even rhythm.** Ours: one column, 20 px
  between fields, 32 px between sections; required is the default and only "(optional)" is marked
  (the text-input element's rule), so no asterisks.
- ref-01 (M3 contact form): **related fields grouped, a glyph naming the group.** Ours: a section
  may carry a leading glyph from the icon map beside its legend (sell: photo, price, locker), and
  `FormRow` puts two short related fields side by side from 768 (Lowest / Highest; First / Last),
  stacked on a phone.

## What we deliberately do not take

- ref-01: glyphs beside every field (ours name the section only), M3's floating labels and lilac.
- ref-02: the red asterisks and Fluent's bottom-accent focus (ours: the gated ink ring).
- ref-03: GOV.UK's 2 px black boxes and one question per page (ours: a page may hold sections).

## Our states to design

- A form at rest; with field errors and the **error summary** at the top (a `role="alert"` box,
  focused on submit, each error a link that focuses its field: GOV.UK's pattern, the shop's
  critical tone); the API's whole-form refusal ("This email is already registered"); sending
  (actions busy, fields disabled); sent.
- `FormActions`: primary submit and a secondary (Cancel / Back); full width and stacked on a phone,
  right-aligned from 768; sticky at the bottom of a long form on a phone.
- Section with and without glyph and hint; FormRow; widths short / medium / full.
- Widths: 390, 768, 1440.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the harness's live cell (`/harness/components/form-layout?live=profile`), a profile form built
from these parts, against the real API and DB, signed in as a throwaway account:
1. **Saves**: a new full name is sent by `PATCH /api/users/me` and the users row has it; the form
   says "Saved" and a reload shows the new name.
2. **Refuses before sending**: a 1-letter name and a 5-letter new password show the error summary
   (focused, two links) and the fields' errors; zero requests; each link focuses its field.
3. **The API's refusal**: a 400 from the API (forced through the route) shows its message in the
   summary and changes nothing in the row.
4. **Sending**: while the request is held, the actions are busy and the fields disabled; a second
   submit sends nothing.
5. **Keyboard**: Tab order is the fields in reading order, then Cancel, then Save; Enter submits.
