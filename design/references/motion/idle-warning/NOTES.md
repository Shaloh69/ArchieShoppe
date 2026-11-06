# motion/idle-warning

Idle timeout warning (the motion of the gated idle prompt). Kiosk, 1080x1920 portrait.

Status: references saved 2026-11-06, each opened and looked at (frame strips of the shots' own videos and GIFs: `qa/.frames.mjs`, `qa/.gifframes.mjs`).

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-session-expire-frames.png (1600x1288) | https://dribbble.com/shots/11530491-Session-Expire-Timeout-UI-Interaction | Dribbble 11530491, Session Expire/Timeout UI Interaction (Hiran Karu), its own GIF, 16 frames over 10 s | 2026-11-06 | yes, design only: one exam screen: it dims (1.25 s) and a dialog "Your Session is About to Expire" comes up with a red 02:00 that counts; at 00:00 it becomes "Your Session Expired" |
| ref-02-dribbble-payment-expiry-bar-frames.png (1600x1288) | https://dribbble.com/shots/27858366-Payment-Session-Timeout-Animation | Dribbble 27858366, Payment Session Timeout Animation (Abha Mahto), its own mp4, 16 frames over 4 s | 2026-11-06 | yes, design only: one phone screen on white: an "Expires in 00:40" bar drains; near the end (00:28) the teal bar turns red and keeps draining to 00:00 |

## What we take

- ref-01: **the screen dims first, then the warning comes up over it, counting in seconds**. Ours: the scrim fades in (400 ms), the card rises 24 px (320 ms after 80); each second drops in (200 ms).
- ref-02: **near the end it turns red**. Ours: in the last 5 seconds each tick starts red and 8 % larger and settles back to the amber ring in 700 ms, so every second reads as more urgent while the rest frame stays the gated amber.
- Wired: `components/unithrift/kiosk-idle-guard.tsx` now uses the gated prompt's hook (30 s idle + 15 s warning = the same 45 s total), never on /welcome or /harness, logout + /welcome at zero.

## What we deliberately do not take

- ref-01: minutes, an "expired" dialog (the kiosk goes straight back to the start).
- ref-02: a progress bar (the ring and number are the gated design).
- Never: a rest frame different from the gated idle-prompt (its baselines pass unchanged).

## Our states to design

- **arrive** (dim + rise), **tick** 15..6, **urgent** 5..1 (red pulse settling amber), timeout.
- Reduced motion: the prompt and its numbers, no motion.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On `?view=live` with the fake clock: at 31 s the prompt shows 13-15 with `idle-dim` 400, `idle-rise` 320+80, `idle-tick` 200; at 41 s `data-urgent` and `idle-urgent` 700, settling to an identity transform and the amber ring; reduced motion: no animation. Wired into the real kiosk layout: on /buy nothing at 28 s, the prompt at 32 s, I am still here hides it, and with no touch the guard goes to /welcome (no prompt there). The real-time 45 s logout test is `qa/tests/kiosk-idle-timeout.spec.ts`.

## Reference comparison

Verdict (2026-11-06, side-by-side ref-02 opened and read; ref-01 pairs the same capture with a strip already viewed frame by frame; the arrive, urgent and held-urgent baselines read).
- **ref-01 matches in intent:** the screen dims and the warning comes up over it with the time left counting in seconds.
- **ref-02 matches in intent:** it turns red near the end (each of the last five ticks starts red: the held-urgent frame).
- **Deliberately differs:** the red is a pulse that settles back to the gated amber ring (the rest frame stays the gated one), seconds not minutes, no "expired" dialog.
- The gated idle-prompt frames are unchanged (its visual set passes; works 2/2). Now wired into the kiosk layout: the works spec drives /buy to the prompt at 30 s and to /welcome at 45 s.
