# motion/number-change

Balances and counters changing

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-procreator-balance-roll-frames.png (1600x1288) | https://dribbble.com/shots/24121415-Swipe-Tap-Transfer-Innovating-Mobile-Payments | Dribbble shot 24121415, Swipe, Tap, Transfer (ProCreator); 16 frames of its own 13.3 s video at 0.83 s steps | 2026-11-05 | yes, design only: the shot's video frames only; the frames that matter here are 4.15 s and 4.98 s: on the home screen the available balance changes in place from ₹1,74,363 to ₹2,56,395 while the screen around it stays still (the rest of the shot is the transfer flow, used by motion/topup-success) |
| ref-02-assistant-ui-number-roll-frames.png (1600x464) | https://www.assistant-ui.com/design/components/number-roll | assistant-ui design system, Number Roll component: its live demo, the demo box only, captured 8 times per press for two presses of its Random button (`qa/.elementframes.mjs`, 2x), each frame labelled with its real time | 2026-11-05 | yes, design only: the demo element only (the number and its − + Random buttons), no docs chrome; on each press the digits that change roll vertically in their own columns to the new value ("5,475" mid-roll at 0 ms, settled "5,496" by 237 ms; "7,656" rolling to "8,746" by 244 ms), unchanged digits and the comma stay put |

## What the real app has

- Numbers that change while a person looks at them: the wallet balance (`GET /api/wallet/balance`, pesos, after an admin
  approves a top-up, a purchase or a refund), the saved count on a card (`savedCount`), the unread count on the nav's
  notifications (`GET /api/notifications` `unreadCount`), counts on filter chips.
- The gated `components/wallet-balance` has its own count-up for the balance card. This item is the shared piece for every
  other number: `RollingNumber`.

## What we take

- ref-01: **the number changes in place and nothing around it moves**: the label, the currency and the layout stay; only
  the digits change.
- ref-02: **each digit rolls in its own column, only the digits that change move, and it settles quickly** (about 240 ms in
  ref-02). Ours: 320 ms per changed column, each changed column rolls to its new digit (as ref-02's do), grouping commas
  and the currency sign never move; tabular figures so the width does not jump.

## What we deliberately do not take

- ref-01: the dark theme; counting through every intermediate value (a balance does not tick through thousands of values).
- ref-02: rolling on the first draw (ours draws the first value still), the demo's buttons.
- Never: a number that is read aloud digit by digit (one label with the whole value; the columns are hidden), a roll under
  reduced motion, a value shown that the API did not give.

## Our states to design

- **first draw**: still.
- **change**: each changed column rolls to its new digit, 320 ms; a new value mid-roll retargets from where it is.
- **width change** (9 → 10, ₱999 → ₱1,000): the new leading column slides in from the roll direction.
- **reduced motion / QA mode**: the new value at once.
- Sizes: inside body text, a title, a count badge (small).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/number-change?live=wallet` (signed in; the balance from the real API, shown with `RollingNumber`):
1. **Real change**: the buyer's balance reads `GET /api/wallet/balance`; after an admin approves a real top-up and the cell
   refreshes, the shown value equals the new API balance, its accessible name is the new value, and only the columns whose
   digit changed run a roll animation (unchanged columns do not).
2. **Only what changed**: the harness counter's + from 129 to 130 rolls the last two columns and not the first; a step
   to 1,000 adds the new leading column (slid in) and keeps the comma still.
3. **Retarget**: pressing + twice quickly ends on the final value with no stale digit.
4. **First draw** has no animation; reduced motion changes the value with no animation.

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-dribbble-procreator-balance-roll-frames.png` (390),
`review/side-by-side-ref-02-assistant-ui-number-roll-frames.png` (1440); current captures at 390, 768, 1440 in `review/`.
Read 2026-11-05.

Motion checked frame by frame in the works spec (129 → 130, the last column's real transition paused): a 320 ms transform
transition; at 160 ms the strip stands at digit 1.1 on its way from 9 to 0 (decelerating, most of the way there), the
first column has no transition at all. As ref-02, each changed column rolls in its own window and the unchanged ones stay.

- **ref-01 matches in intent:** the balance changes in place, label and layout still (the harness shows balance, count and
  small count in their places).
- **ref-01 deliberately differs:** no counting through intermediate values.
- **ref-02 matches in intent:** per-digit columns, only changed digits roll, separators stay, quick settle (ours 320 ms).
- **ref-02 deliberately differs:** still on first draw; a new leading column slides in rather than rolling from blank.

Works (`qa/tests/works/shop/motion-number-change.works.spec.ts`, 3/3 against the real local API and DB): a throwaway buyer's
balance is read from `GET /api/wallet/balance`, drawn still at first; after a real ₱130 top-up approved by the admin
(`/approve`) and a Refresh, the number's value and its accessible name equal the new API balance (= the DB's
`walletBalance`) and only the columns whose digit changed roll; 129 → 130 rolls columns 1 and 2 and not 3; 999 → 1,000
slides the new leading "1" in (`rn-in`) with the comma still; two quick presses end on "1,002" with no stale digit; under
reduced motion nothing rolls.
