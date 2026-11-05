# components/idle-prompt

The idle-timeout prompt on the kiosk. Today (`components/unithrift/kiosk-idle-guard.tsx`) the kiosk goes back to /welcome
after 45 s without a touch and logs a buyer out (a shared device: the next student must not use the previous one's wallet),
with no warning, so a student reading a long screen loses their place. The prompt warns first: after 30 s idle it says so and
counts the last 15 s; a touch on "I am still here" (or anywhere on it) keeps going; at 0 the same logout + /welcome happens.
Total unchanged: 45 s. Wiring it into the guard happens with the kiosk pages; this item is the prompt and its timing hook.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-hmrc-timeout-dialog.png (1308x858) | https://design.tax.service.gov.uk/examples/service-timeout/default-static/ | HMRC Design System, Service timeout pattern: the timeout warning dialog | 2026-11-05 | yes, design only: the HMRC timeout warning dialog alone (its own example page, cropped by selector): a heavy black border, a bold title "You are about to be signed out", one sentence with the time left in bold ("2 minutes"), a green primary "Stay signed in" and a plain "Sign out" link under it |
| ref-02-antd-modal-countdown.png (1244x410) | https://ant.design/components/modal | Ant Design, Modal: "manual to destroy" demo (closes itself after 5 s) | 2026-11-06 | yes, design only: Ant Design's self-closing modal (captured by script after its demo button, cropped inside the modal; the grey corners are its own scrim): a check icon, a bold title, "This modal will be destroyed after 5 second." and one blue OK |

## What we take

- ref-01: the whole message in two lines (what will happen, and the time left in bold), one strong primary to stay, the way
  out as a quieter second choice.
- ref-02: the countdown is in the sentence itself and the dialog closes by itself when it ends.

## What we deliberately do not take

- "For your security" wording and a sign-out link: on the kiosk the choice is "I am still here" or "Start over".
- Minutes: the kiosk counts 15 seconds, large, so it reads from a step back.

## Our states to design

Hidden (counting idle time); warning with 15..1 s left (large number, "Going back to the start in n s"); a buyer signed in
("You will be logged out" added); reduced motion (number changes, no pulse). 88 px targets.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

With the fake clock: no prompt before 30 s idle; at 30 s it shows 15; touching "I am still here" hides it and restarts the
idle count; "Start over" ends at once; reaching 0 calls the timeout (logout + /welcome in the guard) exactly once; any touch
during the idle count delays the prompt.

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png`, `current-1080x1920.png` and the three baselines read): ref-01's two-line
message with the time left in bold, one strong primary to stay and the way out as the quieter second; ref-02's countdown in the
sentence and a prompt that ends by itself. Differs on purpose: a large ringed number (15 .. 1) above the title so it reads
from a step back, "I am still here" / "Start over" at 88 px instead of a link, "You will be logged out" only when a buyer is
signed in, our palette (the ring in the template's caution amber). Building it found a real bug: the activity listener
restarted the count on the prompt's own Start over tap and hid it before the click landed; taps inside the prompt are now
left to its buttons.
