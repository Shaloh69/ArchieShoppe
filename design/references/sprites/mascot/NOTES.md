# sprites/mascot

Mascot poses for the shop

Status: 3 references saved and checked.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-dribbble-chatbot-feelings.png (1600x1200) | https://dribbble.com/shots/15738978-Friendly-chatbot-mascot-design-with-feelings | Dribbble shot 15738978, Friendly chatbot mascot design with feelings (Minh Quan Tr for Onteractive) | 2026-11-05 | yes, design only: the shot's own still (cdn userupload 31895311 still-*.png), a white rounded card with the headline "Communicate being user-friendly via mascot!", a round white bot with a dark visor face, two oval eyes and a small smile, and three labelled callouts (Emotion EXCITED, Industry, Client's location); no Dribbble chrome |
| ref-02-dribbble-scratch-labs.png (1600x1200) | https://dribbble.com/shots/15100377-Scratch-Labs-Character | Dribbble shot 15100377, Scratch Labs Character (Alfrey Davilla, vaneltia) | 2026-11-05 | yes, design only: the shot's own image, a flat teal fox character typing at a yellow retro computer on a plain light-blue ground, thick dark rounded outline, two-tone fills with a lighter highlight, dot eyes and an open smile; no site chrome |
| ref-03-dribbble-chatbot-feelings-frames.png (1280x720) | https://cdn.dribbble.com/userupload/31895311/file/large-c50ad8884370a4cf1010ced2c3cf667a.mp4 | the same shot 15738978's own 12.0 s video, 12 frames at 1.0 s steps, drawn into one sheet in the browser | 2026-11-05 | yes, design only: the shot's video frames only, each labelled with its time; the bot holds still while its face changes Excited (0-2 s) → Happy (3-4 s) → Sorry (5-6 s, a light wipe across the visor at the change) → Confused (7-9 s, a blue sweat drop) → Thoughtful (10-11 s, eyes up to one side) |

ref-01 and ref-02 downloaded from each shot's own CDN file (`npm run ref` found no image on either page); ref-03 drawn
from ref-01's video in the browser (`video.currentTime` stepped, frames on a canvas; ffmpeg is not installed), since a
motion reference is a frame strip with its timing. Considered and not used: Dribbble service listings ("Custom Cartoon
Mascot In Different Poses", a price card, not a design), Duolingo's illustration guidelines (the pages are navigation
around the art, no single pose sheet found to crop).

## What the real app has

- Today's mascot is `packages/design-system/react/mascot.tsx` (Phase 5B, now scrapped with the rest of the design): a
  terracotta tote bag, three poses (idle, wave, celebrate), built on Framer Motion with a known duplicate-instance bug for
  `repeat: Infinity` (its own comment). The shop no longer mounts it; the kiosk still does until its pages are rebuilt.
- The shop's gated illustration style is `theming/imagery` (`client/shop/components/imagery/spot.tsx`,
  `packages/design-system/themes/shop-imagery.css`): spot inks `--spot-line` (paper-12), `--spot-body` (paper-4),
  `--spot-shade` (paper-6), `--spot-accent` (tag-9 marigold), `--spot-cheer` (positive-9); a 3-unit round-cap line on a
  160 canvas; fills offset (+4, +3) out of register; three registers clarify / encourage / celebrate. The mascot is drawn in
  exactly that style, so it sits beside the spots without looking like a second artist.
- Where the pages will put it (each page cites this item): home (wave), browse with no results (search), sell (point at the
  next step), order ready for pickup (carry), top-up approved and sale completed (celebrate), errors and offline (oops),
  an empty notifications or saved list (rest). No page is rebuilt in this item.

## What we take

- ref-01: **one character with a named set of feelings, each a different face on the same body**, and the feeling
  written beside it as a word. Ours: one canvas-tote character, eight poses, each with a name the pages ask for
  (`pose="search"`), and the harness labels each pose with its name and where it is used.
- ref-01: **a calm, simple face**: two eyes and a small mouth on a plain panel, the face doing the emotional work.
  Ours: two dot eyes and a short mouth on the bag's front panel; brows and a drop are added only where a pose needs them.
- ref-02: **flat fills, a thick dark rounded outline, a lighter highlight band on the body, and a pose that is doing a
  task with a prop** (typing at a computer). Ours: the spot line (paper-12, round caps) over paper fills printed out of
  register, a shade band at the bag's base, and props for the poses that do something (a magnifier for search, a parcel
  for carry, burst lines for celebrate).
- ref-03: **the motion belongs to the face and stays small**: the body holds still while the face changes; a feeling
  changes with one short wipe, and the hold between changes is about two seconds. Ours: idle is a slow 3.2 s breath of 2 px
  and a blink every 5 s; a pose change is one 180 ms face swap; the one-shot gestures (wave 3 swings in 1.2 s, celebrate one
  hop in 0.9 s) play once and stop, then report that they are done.

## What we deliberately do not take

- ref-01: the 3D render, the glossy white plastic, the headset, the dark visor, the purple brand colour and the callout
  labels around it (labels are the harness's, not the art's).
- ref-02: the fox, the teal/red/yellow palette, the computer prop, the light-blue ground (our mascot stands on the page's
  paper), and the outline's full black: ours is the shop's paper-12 ink.
- ref-03: the continuous loop through every feeling: a mascot that keeps changing its face on a page is noise; ours holds
  the one pose the page asks for.
- From today's Phase 5B mascot: terracotta, the Framer Motion infinite loops (the duplicate-instance bug), the pendulum
  tag sway (constant motion in the corner of the eye).
- Never: the mascot as the only carrier of a message (the page's words say it; the mascot is decorative unless given a
  label), or a mascot promising something the system does not do (no "verified" badge in its hands).

## Our states to design

- **Poses (8)**: `idle` (standing, arms down), `wave` (right arm up, one-shot wave), `point` (arm out to the side, toward
  the next step; marigold tag = encourage register), `search` (holding a magnifier, eyes to the side), `carry` (holding a
  parcel up with both arms), `celebrate` (both arms up, green cheer inside the bag, burst lines; one-shot hop), `oops`
  (worried brows, a drop, arms in), `rest` (eyes closed, a small "z").
- **Sizes (5)**: xs 48 (inline, toasts), sm 72, md 112, lg 160 (spot size), xl 224 (page hero, kiosk scale). The line
  stays 3 units on the 160 canvas, so it scales with the art like the spots.
- **Motion**: idle breath and blink (continuous, CSS), pose swap fade, one-shot wave and celebrate (`onDone` fires once
  at the end). Reduced motion: no breath, no blink, no gesture; the pose is drawn at rest and `onDone` still fires at once,
  so a caller never waits. QA mode: everything frozen at rest.
- **Accessibility**: decorative by default (`aria-hidden`); with `label` it is `role="img"` with that label.
- **Placement**: on paper (the page ground) and on a raised surface (a card); the outline must hold on both.

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

No backend: the mascot only draws what it is asked. On `/harness/sprites/mascot?live=mascot`:
1. **Every pose draws its own art**: each of the 8 poses renders an SVG with its `data-mascot-pose`, and each pose's
   drawing differs from idle's (its own prop or face parts present: magnifier, parcel, burst, drop, z, raised arm).
2. **Switching pose** from the live cell's buttons changes the drawn pose, and only the face/arms change (the body path is
   the same element).
3. **One-shot gestures finish and report it**: wave and celebrate run their animation once (the Web Animations API shows
   it running, then finished) and `onDone` fires exactly once per play; Replay plays it again and fires again.
4. **Idle moves, reduced motion does not**: with QA mode off, idle has running breath and blink animations; with
   `prefers-reduced-motion: reduce` it has none, and a wave reports done at once.
5. **Accessibility**: without a label it is hidden from the accessibility tree; with one it is an image with that name.
6. **No layout shift and no errors**: every size's box equals its token (48/72/112/160/224 px) whether animating or not,
   and the page logs no console errors.

## Reference comparison

Side-by-sides (all at 1440): `review/side-by-side-ref-01-dribbble-chatbot-feelings.png`,
`review/side-by-side-ref-02-dribbble-scratch-labs.png`, `review/side-by-side-ref-03-dribbble-chatbot-feelings-frames.png`;
current captures at 390, 768, 1440 in `review/`. Read 2026-11-05. Motion checked frame by frame in the live cell (animations
paused at 0 / 200 / 400 / 600 / 1000 ms for wave, 0 / 135 / 405 / 675 / 900 ms for celebrate): the arm swings back and
forward and comes to rest; celebrate squashes at 135 ms, is at the top of its hop with the burst out at 405 ms, lands by 900.

- **ref-01 matches in intent:** one character, a named set of moods on one body, the mood written beside it (the harness
  labels each pose with its name and where a page uses it); a plain face panel with two eyes and a small mouth doing the work.
- **ref-01 deliberately differs:** flat print, not a 3D render; a canvas tote in the shop's paper inks, not a white bot with a
  visor; no callouts around the art.
- **ref-02 matches in intent:** flat fills under one dark rounded outline, a shade band at the base, a lighter body, and
  poses that do a task with a prop (magnifier, parcel, burst).
- **ref-02 deliberately differs:** our line is the spot line (3 units on 160, paper-12), about half ref-02's weight, so Tote
  sits beside the gated spot illustrations as one hand; no animal, no saturated palette, no coloured ground; fills are offset
  out of register like the spots, which ref-02 does not do.
- **ref-03 matches in intent:** the body holds still and the face changes; changes are short and the rest is calm (a 2 px
  breath over 3.2 s, a blink every 5 s, a 180 ms swap).
- **ref-03 deliberately differs:** no loop through every mood; a page asks for one pose and it stays; gestures play once
  and report done.
- Honest weak spot: at xs (48 px) the line is 0.9 px and the face reads, the tag barely does; xs is for inline use beside
  text only, never as a page's art.

Works (`qa/tests/works/shop/sprites-mascot.works.spec.ts`, 5/5): every pose draws its own parts and no other pose's (body
and face always one element each); the live buttons swap the pose and its parts; wave and celebrate run once (Web Animations
API running, then none), `onDone` fires exactly once per play and again on Replay (`wave,wave,celebrate`); with QA mode off
idle has one running breath and two blinks, under reduced motion none and a wave reports done at once; decorative by default
(`aria-hidden`), labelled it is `role="img"` named "Tote the mascot, <pose>"; every size's box is 48/72/112/160/224 px still
and mid-breath; no page or console errors.

Not used by any page yet: pages cite and mount it when rebuilt. The kiosk keeps `packages/design-system/react/mascot.tsx`
until its pages are rebuilt on this one at xl.
