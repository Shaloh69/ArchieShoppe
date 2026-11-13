import { expect, test } from '../_works';

test('home tour: Next advances', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load', timeout: 90_000 });
  const btn = page.locator('[data-home-tour]');
  await btn.waitFor({ timeout: 30_000 });
  await btn.click();
  const step = () => page.locator('[data-tutorial-step]').getAttribute('data-tutorial-step');
  const first = await step();
  await page.locator('[data-tutorial-next]').click();
  await page.waitForTimeout(500);
  const second = await step();
  console.log('PROBE home first=%s second=%s', first, second);
  expect(second).not.toBe(first);
});

test('nav Help: Next advances', async ({ page }) => {
  await page.goto('/browse', { waitUntil: 'load', timeout: 90_000 });
  const help = page.getByRole('button', { name: /help|how it works|tutorial/i }).first();
  console.log('PROBE help buttons=%d', await page.getByRole('button', { name: /help|how it works|tutorial/i }).count());
  await help.click();
  await page.waitForTimeout(500);
  const dialog = page.getByRole('dialog');
  const text1 = await dialog.innerText();
  await dialog.getByRole('button', { name: /next/i }).click();
  await page.waitForTimeout(500);
  const text2 = await dialog.innerText();
  console.log('PROBE nav same=%s', text1 === text2);
  expect(text2).not.toBe(text1);
});
