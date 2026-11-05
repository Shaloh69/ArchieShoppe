# components/locker-unlock

The locker door, the Open locker button and its 5-second window. Kiosk only (hardware). Pressing it sends UNLOCK_SLOT through
the API to the ESP32 (`hooks/use-open-locker.ts`, kept as it is: ready, sending, open with seconds left, unreachable, the
count of re-opens); the door's solenoid releases for OPEN_SECONDS = 5 s.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-antd-progress-circle.png (1365x560) | https://ant.design/components/progress | Ant Design, Progress: circle demo | 2026-11-05 | yes, design only: three circular progress rings cropped to the demo (caption under it trimmed): a thick blue arc three quarters round with "75%" inside, a red ring with an X (failed), a full green ring with a check (done); round line caps, a pale grey track |
| ref-02-antd-statistic-timer.png (1365x410) | https://ant.design/components/statistic | Ant Design, Statistic: timer (countdown) demo | 2026-11-05 | yes, design only: four timers cropped to the numbers (the docs version badge and caption trimmed): large tabular digits "00:00:03" under a small grey label "Countdown", the same for countup and milliseconds |

## What we take

- ref-01: a thick ring that empties as the 5 seconds run out, and the same ring as the end state: a check (opened) or an X
  (the locker did not answer). The state reads from across the locker bank without reading text.
- ref-02: the seconds as large tabular digits with a small label above ("Door unlocked"), so the number never jitters.

## What we deliberately do not take

- Percent and hours/minutes formats: five seconds are shown as "5", "4", ...
- Blue / red / green as the only signal: each state also has its words and its glyph; template palette.

## Our states to design

Ready ("Stand at locker S-02, then press Open locker"; the big button); sending ("Opening…", button busy); open (the ring
running down from 5 with the seconds inside, "Open the door now", the button off); opened again later (Open again); the
window ended (ring full grey, "Did the door open?" with Open again); unreachable (X ring, "The locker did not answer", Try
again and "Ask an attendant"); reduced motion (the ring steps per second instead of sweeping). 88 px targets.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

Against the real local API with a throwaway HELD order: pressing Open locker calls verify-personal-code with open:true and the
open state counts 5 to 0 then offers Open again; with no ESP32 connected locally the API answers unlocked:false and the
unreachable state shows with Try again. On the kiosk PC (reachable over SSH, board on COM5): the solenoid of that slot clicks
and the door opens for 5 s (checked on the hardware when the kiosk pages are switched; not from this machine).

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png`, `current-1080x1920.png` and the five state baselines read): ref-01's
thick ring with round caps on a pale track, emptying as the window runs out (green while open), and the same ring as the end
state with an X when the locker did not answer; ref-02's large tabular digits under a small label ("Door unlocked", "5").
Differs on purpose: seconds instead of percent, the locker name inside the ring before and after the window, every state also
said in words with one large button (Open locker, Unlocked: n s left, Open again, Try again) and Ask an attendant when it fails.
Works: a real pickup code goes to verify-personal-code with open:true; with no board here the API says unlocked:false and the
unreachable state shows; a stubbed reachable board counts 5 to 0, then Open again opens again. Hardware not checked: the board
is on the kiosk PC and talks to the live API, and redesign work never touches the live database (CLAUDE.md §2); checked on the
solenoid when the rebuilt kiosk is deployed (Phase 6).
