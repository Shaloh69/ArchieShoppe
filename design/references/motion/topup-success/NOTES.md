# motion/topup-success

Top-up approved, wallet credited

Status: 2 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-procreator-transfer-success-frames.png (1600x1288) | https://dribbble.com/shots/24121415-Swipe-Tap-Transfer-Innovating-Mobile-Payments | Dribbble shot 24121415, Swipe, Tap, Transfer: Innovating Mobile Payments (ProCreator); 16 frames of its own 13.3 s video at 0.83 s steps | 2026-11-05 | yes, design only: the shot's video frames only (a dark phone on a grey plinth, as filmed); the home balance rolls up (₹1,74,363 at 4.15 s to ₹2,56,395 at 4.98 s); a transfer of ₹34,500 is typed and sent; then a dot (9.97 s) bursts into a large ₹ glyph with confetti shapes (10.8 s), which becomes a green check in a ring with "Transaction Successful" (11.63 s), and the receipt details slide up under it with Continue (12.46 s) |
| ref-02-dribbble-coinly-wallet-coins-frames.png (1600x1288) | https://dribbble.com/shots/23326478-Coinly-App-Design-Animation-Wallet-Screen | Dribbble shot 23326478, Coinly App Design & Animation, Wallet Screen (Ivan Ermakov for Moonsight); 16 frames of its own 16.0 s video at 1.0 s steps | 2026-11-05 | yes, design only: the shot's video frames only, three phones on orange; request / send money sheets with keypads, a "Money Requested!" confirmation card; then the wallet screens empty (8 s), the balances draw ($123,86 / $450,77 / $1050,50) and gold coins and purple gems fall into the lower part of each screen and pile up (10-12 s) before the lists slide back up over them |

Both drawn from the shots' own videos (`qa/.frames.mjs`).

## What the real app has

- A top-up is not instant: the buyer sends GCash and records a request (`POST /api/wallet/top-up`, status `pending`); an
  admin matches it and approves (`POST /api/wallet/admin/top-ups/:id/approve` → `paid`, the wallet incremented by the
  amount) or rejects (`… /reject` → `rejected`, wallet unchanged). The buyer sees it through
  `GET /api/wallet/payments` (status per request) and `GET /api/wallet/balance` (pesos), and a `TOPUP_DECIDED`
  notification. Money moves only by admin action (`docs/decisions/manual-money-only.md`).
- So the success moment cannot follow a button press: it plays when a request the buyer is waiting on turns `paid`,
  read from the API, with the real amount and the real new balance.

## What we take

- ref-01: **the outcome is drawn as a short sequence: a mark grows, becomes a check in a ring, the words say what
  happened, then the details come up under it**. Ours: a marigold coin drops into the wallet glyph (420 ms), a check draws
  in a green ring (360 ms), "₱{amount} added to your wallet" with "Approved by an admin" and the time, then the new
  balance line and Done.
- ref-02: **the money arrives into the balance place, and it settles**. Ours: one coin, not a rain: it lands in the
  wallet glyph and the balance line beneath updates to the real new balance (the count-up itself is `motion/number-change`).

## What we deliberately do not take

- ref-01: the dark theme, the 3D plinth, confetti shapes, a burst for a sent transfer (we celebrate only money arriving,
  and only when an admin approved it).
- ref-02: the rain of coins and gems over the screen (too much for a wallet credit, and it hides the numbers), the
  orange ground, the request-money flows (not in this system).
- Never: a success drawn for a request the API still calls `pending`, or one that is not the buyer's; a rejected top-up
  drawn as anything but calm and plain; a typed amount (always the API's).

## Our states to design

- **waiting**: a pending request, quiet: "Waiting for an admin to match your GCash payment" (no motion).
- **approved**: the sequence (coin drop, check, words, balance), then at rest until Done.
- **rejected**: no motion, a warning glyph: "Top-up not approved. Your wallet was not changed." with the amount.
- **none**: nothing pending and nothing newly decided: nothing drawn (an old approved request is never re-celebrated).
- Reduced motion / QA mode: the approved card drawn at rest, no drop, no draw.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `/harness/motion/topup-success?live=watch&every=1000` (signed in as a real buyer; the watcher polls the real API):
1. **Waiting**: a buyer's real `POST /api/wallet/top-up` request shows the waiting state.
2. **Approved**: when an admin approves it through the real API, the card plays `approved` with the request's amount, and
   the balance it shows equals `GET /api/wallet/balance` (the old balance plus the amount, checked against the DB's
   `walletBalance`).
3. **Rejected**: a second request rejected by the admin shows the calm rejected state with its amount; the balance is
   unchanged.
4. **No re-celebration**: reloading the page after the approval draws nothing for that request.
5. **Motion**: with motion on the approved card runs its coin drop and check draw once; under reduced motion none.

## Reference comparison

Side-by-sides: `review/side-by-side-ref-01-dribbble-procreator-transfer-success-frames.png` (390),
`review/side-by-side-ref-02-dribbble-coinly-wallet-coins-frames.png` (1440); current captures at 390, 768, 1440 in
`review/`. Read 2026-11-05.

Motion checked frame by frame (the approved frame's real animations paused, QA mode off): 0 ms coin hidden 28 px above;
200 ms coin visible at the wallet's lip; 340 ms 6 px into it; 420 ms coin gone into the wallet, ring starting
(dash offset 80); 560 ms ring nearly drawn (12), tick starting (80); 740 ms ring and tick done (0 / 6.6), words at 0.89;
880 ms words in, balance 0.84; 1000 ms everything at rest. Like ref-01 the mark comes first, then the check, then the
words and the details; like ref-02 the money lands in the place of the balance.

- **ref-01 matches in intent:** a short ordered sequence for the outcome (mark → check in a ring → "added to your
  wallet" → the new balance and Done), then it holds.
- **ref-01 deliberately differs:** paper, not a dark stage; one coin instead of a ₹ burst with confetti; only for money
  an admin approved, never for a transfer out.
- **ref-02 matches in intent:** the money arrives into the wallet, where the balance is, and settles there.
- **ref-02 deliberately differs:** a single coin, no rain of coins and gems over the numbers, no orange ground.
- Waiting and rejected are drawn without any motion, with the amount in words; a rejected top-up says the wallet was not
  changed.

Works (`qa/tests/works/shop/motion-topup-success.works.spec.ts`, 3/3 against the real local API and DB): a throwaway
buyer's real ₱150 request shows "waiting" with ₱150.00; the admin's real approval (`POST
/api/wallet/admin/top-ups/:id/approve`) is picked up by the watcher within a second and plays "approved" with amount 150,
a balance equal to `GET /api/wallet/balance` (old + 150) and to the DB's `walletBalance`, with the drop, draw and words
animations; a reload shows nothing for that request; a second request (₱120) rejected by the admin shows "Top-up of
₱120.00 not approved" and "Your wallet was not changed." with the balance the same, and OK clears it; under reduced motion
the approved card has no animation.

Not mounted on a page yet: the rebuilt `/wallet` page mounts `useTopUpWatch` + `TopUpSuccessCard` above the balance.
