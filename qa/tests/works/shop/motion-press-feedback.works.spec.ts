import type { Locator, Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * motion/press-feedback works check (design/references/motion/press-feedback/NOTES.md). On the board of gated controls:
 * 1 hover changes each control's drawn state and press changes it from rest; 2 every feedback transition is 80-200 ms;
 * 3 Tab draws the focus outline, a mouse press does not; 4 reduced motion collapses the transitions, hover still changes.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const CELLS = ['button-primary', 'button-outline', 'chip', 'icon-button', 'checkbox', 'switch', 'segmented'];

async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}

/** The control a person presses: the button, or for a hidden input the visible row/label that draws it. */
function control(page: Page, id: string): Locator {
  const cell = page.locator(`[data-press="${id}"]`);
  if (id === 'checkbox' || id === 'switch') return cell.locator('label').first();
  if (id === 'segmented') return cell.locator('label.segment').nth(1);
  return cell.locator('button').first();
}

/** What the control draws: computed styles of it, its ::before, and the drawn boxes inside it. */
const look = (el: Locator) =>
  el.evaluate((root) => {
    const parts = [root, ...Array.from(root.querySelectorAll<HTMLElement>('.choice-box, .choice-switch, .segment-lead, svg'))];
    const pick = (cs: CSSStyleDeclaration) => [cs.backgroundColor, cs.borderColor, cs.boxShadow, cs.opacity, cs.translate, cs.transform, cs.outlineStyle, cs.color].join('|');
    return parts.map((p) => pick(getComputedStyle(p)) + '#' + pick(getComputedStyle(p, '::before'))).join(' / ');
  });

/** The longest feedback transition on the control, its ::before and drawn boxes, in ms. */
const longest = (el: Locator) =>
  el.evaluate((root) => {
    const parts = [root, ...Array.from(root.querySelectorAll<HTMLElement>('.choice-box, .choice-switch'))];
    const ms = (s: string) => Math.max(0, ...s.split(',').map((x) => (x.trim().endsWith('ms') ? parseFloat(x) : parseFloat(x) * 1000)).filter((n) => !Number.isNaN(n)));
    return Math.max(...parts.flatMap((p) => [ms(getComputedStyle(p).transitionDuration), ms(getComputedStyle(p, '::before').transitionDuration)]));
  });

async function open(page: Page) {
  await page.goto('/harness/motion/press-feedback', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-press="segmented"] label.segment').first().waitFor();
  await page.mouse.move(0, 0);
}

test.describe('press feedback', () => {
  test('hover and press change every control; every transition is 80-200 ms', async ({ page }) => {
    await motionOn(page);
    await open(page);
    for (const id of CELLS) {
      const el = control(page, id);
      const rest = await look(el);
      await el.hover();
      await page.waitForTimeout(260);
      const hovered = await look(el);
      expect(hovered, `${id} hover`).not.toBe(rest);
      const box = (await el.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(260);
      const pressed = await look(el);
      expect(pressed, `${id} press`).not.toBe(rest);
      await page.mouse.up();
      await page.mouse.move(0, 0);
      await page.keyboard.press('Escape');
      const t = await longest(el);
      expect(t, `${id} transition ${t} ms`).toBeGreaterThanOrEqual(80);
      expect(t, `${id} transition ${t} ms`).toBeLessThanOrEqual(200);
    }
  });

  test('Tab draws the focus ring; a mouse press does not', async ({ page }) => {
    await motionOn(page);
    await open(page);
    const ring = (sel: Locator) => sel.evaluate((n) => {
      const f = document.activeElement as HTMLElement | null;
      if (!f) return 'none';
      const target = n.contains(f) || n === f ? f : n;
      const cs = getComputedStyle(target);
      const drawn = target.closest('label')?.querySelector<HTMLElement>('.choice-box, .choice-switch');
      const dcs = drawn ? getComputedStyle(drawn) : null;
      return [cs.outlineStyle, cs.outlineWidth, getComputedStyle(target, '::before').outlineStyle, dcs?.outlineStyle ?? '', dcs?.boxShadow ?? ''].join('|');
    });
    for (const id of ['button-primary', 'chip', 'icon-button']) {
      const el = control(page, id);
      await el.click();
      const mouse = await ring(el);
      expect(mouse.split('|')[0], `${id}: no ring after a mouse press`).toBe('none');
      await page.mouse.move(0, 0);
    }
    // keyboard: walk with Tab and check that each control's own ring appears
    for (const id of ['button-primary', 'button-outline', 'chip', 'icon-button']) {
      const el = control(page, id);
      await el.evaluate((n) => (n as HTMLElement).blur());
      await page.locator('h1').click();
      for (let i = 0; i < 20 && !(await el.evaluate((n) => n === document.activeElement)); i++) await page.keyboard.press('Tab');
      expect(await el.evaluate((n) => n === document.activeElement), `${id} reached by Tab`).toBe(true);
      expect(await el.evaluate((n) => n.matches(':focus-visible'))).toBe(true);
      const styles = await ring(el);
      expect(styles.split('|').slice(0, 3).some((s) => s === 'solid'), `${id} ring: ${styles}`).toBe(true);
    }
  });

  test('reduced motion: transitions collapse, hover still changes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await motionOn(page);
    await open(page);
    for (const id of ['button-primary', 'chip', 'switch']) {
      const el = control(page, id);
      expect(await longest(el), id).toBeLessThan(1);
      const rest = await look(el);
      await el.hover();
      await page.waitForTimeout(100);
      expect(await look(el), `${id} hover`).not.toBe(rest);
      await page.mouse.move(0, 0);
      await page.waitForTimeout(100);
    }
  });
});
