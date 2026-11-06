import type { Locator, Page } from '@playwright/test';

/** The dev servers run in QA mode, which stops animations; a motion works spec strips it so the real motion runs. */
export async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}

/** The CSS animations running on an element, as "name:duration" (and "+delay" when there is one). */
export function animationsOf(el: Locator) {
  return el.evaluate((node) =>
    node.getAnimations().flatMap((a) => {
      if (!('animationName' in a)) return [];
      const t = (a.effect as KeyframeEffect).getTiming();
      return [`${(a as CSSAnimation).animationName}:${t.duration}${t.delay ? `+${t.delay}` : ''}`];
    }),
  );
}
