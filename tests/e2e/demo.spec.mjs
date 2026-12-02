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
