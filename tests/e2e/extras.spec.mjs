import { test, expect } from '@playwright/test';

const panelRows = (page) => page.evaluate(() => {
  const host = document.querySelector('[data-matframe-devtools]');
  return host ? [...host.shadowRoot.querySelectorAll('li:not(.empty)')].map((li) => li.className + ' ' + li.textContent) : [];
});

test.describe('devtools overlay', () => {
  test('shows messages in and out, and dropped messages with the reason', async ({ page }) => {
    await page.goto('/tests/fixtures/devtools.html');
    await page.waitForFunction(() => document.getElementById('dbg').ready);
    await page.evaluate(() => document.getElementById('dbg').call('echo', 1));
    await expect.poll(async () => (await panelRows(page)).join('\n')).toContain('result');
    const rows = (await panelRows(page)).join('\n');
    expect(rows).toMatch(/in.*#dbg.*hello/);
    expect(rows).toMatch(/out.*#dbg.*call echo\(1 args\)/);
    expect(rows).toMatch(/in.*#dbg.*result #\d+ ✓/);
    expect(rows).toMatch(/drop.*#wrong.*origin not allowed/);
    expect(rows).not.toContain('#quiet'); // frames without debug stay silent
  });
});

test.describe('server rendering', () => {
  test('skeleton and height are there before JavaScript, then the element takes over', async ({ page }) => {
    await page.goto('/ssr');

    // No MatFrame script yet: the declarative shadow root alone draws the skeleton and reserves space.
    const before = await page.evaluate(() => {
      const el = document.getElementById('s');
      return { defined: !!customElements.get('mat-frame'), skeleton: !!el.shadowRoot?.querySelector('.skel'), height: el.getBoundingClientRect().height };
    });
    expect(before).toEqual({ defined: false, skeleton: true, height: 240 });

    await page.addScriptTag({ url: '/matframe.js' });
    await expect.poll(() => page.evaluate(() => document.getElementById('s').state)).toBe('ready');
    expect(await page.evaluate(() => document.getElementById('s').call('echo', 2))).toEqual({ x: 2, origin: 'http://localhost:4173' });
  });
});
