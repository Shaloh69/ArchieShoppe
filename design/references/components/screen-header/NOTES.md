# components/screen-header

Header + steps strip for each kiosk flow (buy: code, item, confirm, open locker; sell: code, locker, photo). Kiosk only: the
shop's `components/stepper` is a form stepper at phone/desktop scale; the kiosk needs a screen title, a Back/Cancel and the
steps at touch scale, read from 2 m away.

Status: references saved and checked by eye 2026-11-06.

| File | Source URL | Author / product | Captured | Checked |
|---|---|---|---|---|
| ref-01-uswds-step-indicator-header.png (1624x326) | https://designsystem.digital.gov/components/step-indicator/ | U.S. Web Design System, Step indicator: counters with a heading | 2026-11-05 | yes, design only: USWDS's counters variant cropped by selector: five numbered circles joined by thick segments (done dark navy, current blue, to do grey outline), labels under each with the current one bold blue, and under it the heading line: a filled circle with the step number, "of 5" and the step name in bold |
| ref-02-antd-steps-navigation.png (1854x580) | https://ant.design/components/steps | Ant Design, Steps: navigation type | 2026-11-05 | yes, design only: Ant Design's navigation Steps demo cropped to the demo (caption under it trimmed): three rows of steps separated by chevrons, a done step with a check in a tinted circle, the current number in a tinted circle, waiting steps grey; the active step underlined by a thick bar; one row with a subtitle and description per step |

## What we take

- ref-01: the "3 of 5 Step name" heading line as the screen's own title, so the step and where it sits read as one sentence;
  done / current / to do told apart by fill and weight as well as colour.
- ref-02: chevrons between steps (a flow, not a progress bar), and the current step underlined by a thick bar: big enough
  to read on the 1080 x 1920 portrait screen from arm's length.

## What we deliberately do not take

- Five or more steps with long labels: kiosk flows are three or four steps; labels are one or two words.
- Timers and descriptions under steps (ref-02's first row): the kiosk says one thing per screen in the body.
- Blue: our template palette (`theming/palette`) is used at kiosk scale.
- Clicking a step to jump back: Back is one large button on the header, steps are not targets (touch mistakes).

## Our states to design

Each step position in buy (code → item → confirm → open) and sell (code → locker → photo); a screen without steps (welcome,
help, out of service: header only); Back available / hidden (first step, and after a locker opened, when going back would
mislead); Cancel to welcome; long item title truncated in the heading; reduced motion (no slide between steps).

## Works check (CLAUDE.md §1.2): the real actions this item must be proven to do

On the real kiosk flows against the local API: the header shows the right step on each screen of buy and sell; Back returns
to the previous screen with what was typed kept; Cancel returns to welcome and clears the session; no Back after the locker
opened (the order is already HELD or the door already unlocked); on the hardware when reachable, the header stays put while
the locker opens.

## Reference comparison

Verdict (2026-11-06, `review/side-by-side-ref-0*.png`, `current-1080x1920.png` read): ref-01's two parts are both here (the
strip with numbered markers over their labels, done / current / to do told apart by fill as well as colour, and under it the
"n of N Step name" line with the number in a filled circle); ref-02's chevrons between steps and the thick underline on the
current step. Differs on purpose: a bar above them with Back (hidden on the first step and after a locker opened) and Cancel
at 88 px, the screen title under the line, three or four steps only, our palette (done in the template's positive green),
steps not tappable. First capture cut four-step labels ("Your ...", "Confi..."): labels moved under their markers so they wrap.
