import { test, expect } from '@playwright/test';

// Every test runs against the source build and the minified build,
// plus a mixed setup (minified parent, source child) to prove they interoperate.
const builds = [
  { name: 'source', q: 'lib=matframe.js' },
  { name: 'minified', q: 'lib=matframe.min.js' },
  { name: 'mixed', q: 'lib=matframe.min.js&childLib=matframe.js' }
];

for (const b of builds) {
  test.describe(`core (${b.name})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/tests/fixtures/parent.html?${b.q}`);
      await page.waitForFunction(() => document.getElementById('a').ready, null, { timeout: 8000 });
    });

    const childFrame = (page) => page.frames().find((f) => f.url().includes('child.html') && f.url().includes('4174') && f.parentFrame() === page.mainFrame() && f.url().includes('lib='));

    test('handshake across two real origins, with an origin allowlist', async ({ page }) => {
      expect(await page.evaluate(() => document.getElementById('a').state)).toBe('ready');
      const r = await page.evaluate(() => document.getElementById('a').call('echo', 5));
      expect(r).toEqual({ x: 5, origin: 'http://localhost:4173' });
    });

    test('auto-height follows the content', async ({ page }) => {
      const before = await page.evaluate(() => parseInt(document.getElementById('a').style.height, 10));
      await page.evaluate(() => document.getElementById('a').call('addRows', 5));
      await expect.poll(() => page.evaluate(() => parseInt(document.getElementById('a').style.height, 10))).toBeGreaterThan(before + 150);
    });

    test('auto-height also shrinks when content is removed', async ({ page }) => {
      await page.evaluate(() => document.getElementById('a').call('addRows', 6));
      await expect.poll(() => page.evaluate(() => parseInt(document.getElementById('a').style.height, 10))).toBeGreaterThan(250);
      const tall = await page.evaluate(() => parseInt(document.getElementById('a').style.height, 10));
      await page.evaluate(() => document.getElementById('a').call('removeRows'));
      await expect.poll(() => page.evaluate(() => parseInt(document.getElementById('a').style.height, 10))).toBeLessThan(tall - 200);
    });

    test('errors keep name, message, code and data across the boundary', async ({ page }) => {
      const e = await page.evaluate(async () => {
        try { await document.getElementById('a').call('fail'); } catch (err) { return { name: err.name, message: err.message, code: err.code, data: err.data, remote: err.remote }; }
      });
      expect(e).toEqual({ name: 'ValidationError', message: 'Email is invalid', code: 'E_BAD', data: { field: 'email' }, remote: true });
    });

    test('values that cannot be cloned reject clearly instead of hanging', async ({ page }) => {
      const r = await page.evaluate(async () => {
        const a = document.getElementById('a'); const out = [];
        try { await a.call('echo', () => 1); } catch (e) { out.push(e.name); }
        try { await a.call('giveFunction'); } catch (e) { out.push(e.name); }
        return out;
      });
      expect(r).toEqual(['DataCloneError', 'DataCloneError']);
    });

    test('parent can abort a call and the child handler sees it', async ({ page }) => {
      const r = await page.evaluate(async () => {
        const c = new AbortController();
        const p = document.getElementById('a').request('slow', [2000], { signal: c.signal });
        setTimeout(() => c.abort(), 100);
        try { await p; return 'resolved'; } catch (e) { return e.name; }
      });
      expect(r).toBe('AbortError');
      await expect.poll(() => childFrame(page).evaluate(() => window.log.length)).toBe(1);
    });

    test('per-call timeout rejects and cancels', async ({ page }) => {
      const r = await page.evaluate(async () => {
        try { await document.getElementById('a').request('slow', [2000], { timeout: 150 }); } catch (e) { return e.message; }
      });
      expect(r).toContain('Timed out calling "slow"');
    });

    test('an already aborted signal rejects immediately', async ({ page }) => {
      const r = await page.evaluate(async () => {
        const c = new AbortController(); c.abort();
        try { await document.getElementById('a').request('echo', [1], { signal: c.signal }); } catch (e) { return e.name; }
      });
      expect(r).toBe('AbortError');
    });

    test('child can call the parent, per-method origins are enforced', async ({ page }) => {
      const f = childFrame(page);
      expect(await f.evaluate(() => callParent('open'))).toBe('ok:"open-ok"');
      expect(await f.evaluate(() => callParent('secret'))).toContain('Origin not allowed to call "secret"');
    });

    test('child can abort a call to the parent', async ({ page }) => {
      const f = childFrame(page);
      const r = await f.evaluate(() => { const c = new AbortController(); const p = callParent('slowParent', { signal: c.signal }); setTimeout(() => c.abort(), 100); return p; });
      expect(r).toContain('AbortError');
      await expect.poll(() => page.evaluate(() => window.parentLog)).toEqual(['parent-aborted']);
    });

    test('fallback reasons: slow vs loaded-but-silent vs blocked, and late handshake recovers', async ({ page }) => {
      await expect.poll(() => page.evaluate(() => Object.keys(window.errs).sort().join(',')), { timeout: 6000 }).toBe('b,c,d,e');
      const errs = await page.evaluate(() => window.errs);
      expect(errs.c.reason).toBe('timeout');      // never loaded within 1.5 s
      expect(errs.b.reason).toBe('no-handshake'); // page without MatFrame
      expect(errs.d.reason).toBe('no-handshake'); // X-Frame-Options: DENY
      expect(errs.e.reason).toBe('no-handshake'); // answered too late at first...
      await expect.poll(() => page.evaluate(() => document.getElementById('e').state), { timeout: 5000 }).toBe('ready'); // ...then recovers
      expect(await page.evaluate(() => document.getElementById('c').errorReason)).toBe('timeout');
    });

    test('a call queued before the handshake can be aborted', async ({ page }) => {
      const r = await page.evaluate(async () => {
        const g = document.getElementById('g');
        const c = new AbortController();
        const p = g.request('x', [], { signal: c.signal });
        c.abort();
        try { await p; } catch (e) { return e.name; }
      });
      expect(r).toBe('AbortError');
    });

    test('warns when origin can never match because of the sandbox', async ({ page }) => {
      const w = await page.evaluate(() => window.warnings.join('\n'));
      expect(w).toContain('[matframe] MF-SANDBOX');
      expect(w).toContain('"null"');
      expect(w).toMatch(/\[matframe\] MF-ORIGIN: origin mismatch on #w: expected http:\/\/127\.0\.0\.1:4174, got null/);
      expect(w).toContain('github.com/bossartemii/matframe#console-messages');
    });

    test('theme is synced to the child', async ({ page }) => {
      await page.evaluate(() => document.getElementById('a').setAttribute('theme', 'dark'));
      await expect.poll(() => childFrame(page).evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    });
  });
}

test.describe('protocol and safety', () => {
  test('two-stage handshake: a slow app is not mistaken for a blocked one', async ({ page }) => {
    await page.goto('/tests/fixtures/deferred-parent.html');
    const q = () => page.evaluate(() => { const f = document.getElementById('q'); return { state: f.state, connected: f.connected, ready: f.ready, events: window.qEvents.join(',') }; });
    await expect.poll(async () => (await q()).connected).toBe(true);
    await page.waitForTimeout(800); // longer than handshake-grace="500"
    expect(await q()).toEqual({ state: 'loading', connected: true, ready: false, events: 'mf-connect' });
    expect(await page.evaluate(() => document.getElementById('q').call('status'))).toBe('booting'); // calls work while preparing
    await page.evaluate(() => document.getElementById('q').call('finish'));
    await expect.poll(async () => (await q()).state, { timeout: 5000 }).toBe('ready');
    expect((await q()).events).toBe('mf-connect,mf-ready');
  });

  test('an incompatible child protocol fails loudly', async ({ page }) => {
    await page.goto('/tests/fixtures/parent.html');
    await expect.poll(() => page.evaluate(() => document.getElementById('p').errorReason)).toBe('protocol');
  });

  test('a 100vh feedback loop is stopped instead of growing forever', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1000, height: 300 });
    await page.goto('/tests/fixtures/parent.html');
    await page.evaluate(() => document.getElementById('r').scrollIntoView());
    await expect.poll(() => page.evaluate(() => window.loops.length), { timeout: 45000 }).toBe(1);
    const h = await page.evaluate(() => document.getElementById('r').style.height);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => document.getElementById('r').style.height)).toBe(h);
  });
});
