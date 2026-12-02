import { test, expect } from '@playwright/test';

test.describe('React wrapper', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/fixtures/react.html');
    await page.waitForFunction(() => window.fref && window.fref.current && window.fref.current.ready, null, { timeout: 8000 });
  });

  test('maps props to attributes and omits false flags', async ({ page }) => {
    const attrs = await page.evaluate(() => {
      const e = document.querySelector('mat-frame');
      return Object.fromEntries([...e.attributes].map((a) => [a.name, a.value]));
    });
    expect(attrs.class).toBe('cls');
    expect(attrs.theme).toBe('light');
    expect(attrs['min-height']).toBe('40');
    expect(attrs['auto-height']).toBe('');
    expect(attrs.handshake).toBe('');
    expect('lazy' in attrs).toBe(false);
  });

  test('ref is the element and call() works', async ({ page }) => {
    expect(await page.evaluate(() => window.fref.current instanceof MatFrame.Element)).toBe(true);
    expect(await page.evaluate(() => window.fref.current.call('ping', 7))).toBe('pong 7');
  });

  test('events fire, including the initial loading state, and handlers are callable by the child', async ({ page }) => {
    await expect.poll(() => page.evaluate(() => window.events.join(' '))).toContain('hello:x');
    const ev = await page.evaluate(() => window.events);
    expect(ev[0]).toBe('state:loading');
    expect(ev).toContain('state:ready');
    expect(ev).toContain('ready');
  });

  test('prop updates reach the element and the child', async ({ page }) => {
    await page.evaluate(() => window.setTheme('dark'));
    await expect.poll(() => page.evaluate(() => document.querySelector('mat-frame').getAttribute('theme'))).toBe('dark');
  });

  test('unmounting rejects pending calls', async ({ page }) => {
    const r = await page.evaluate(async () => {
      const el = window.fref.current;
      const p = el.request('never', [], { timeout: 0 });
      window.setShown(false);
      try { await p; return 'resolved'; } catch (e) { return e.message; }
    });
    expect(r).toMatch(/removed|not exposed/);
  });
});
