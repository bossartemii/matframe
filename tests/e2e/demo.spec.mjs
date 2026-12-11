import { test, expect } from '@playwright/test';

for (const width of [1280, 390]) {
  test(`demo page works at ${width}px with no errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/docs/index.html');
    await expect.poll(() => page.evaluate(() => document.getElementById('f1').state)).toBe('ready');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
  });
}

test('"Show the protocol" opens the devtools overlay with live messages', async ({ page }) => {
  await page.goto('/docs/index.html');
  await expect.poll(() => page.evaluate(() => document.getElementById('f1').state)).toBe('ready');
  await page.click('#proto');
  const rows = () => page.evaluate(() => {
    const host = document.querySelector('[data-matframe-devtools]');
    return host ? [...host.shadowRoot.querySelectorAll('li:not(.empty)')].map((li) => li.textContent).join('\n') : '';
  });
  await expect.poll(rows).toMatch(/call getInfo/);
  await expect.poll(rows).toMatch(/result #\d+/);
  await page.click('#proto');
  expect(await page.evaluate(() => !!document.querySelector('[data-matframe-devtools]'))).toBe(false);
});
