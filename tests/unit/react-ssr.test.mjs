import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { MatFrame } from '../../react/index.mjs';

test('server-side rendering produces escaped attributes and no false flags', () => {
  const html = renderToString(React.createElement(MatFrame, {
    src: 'https://x.com/?a=1&b=2', autoHeight: true, lazy: false, theme: 'dark', timeout: 8000, className: 'w'
  }));
  assert.equal(html, '<mat-frame class="w" src="https://x.com/?a=1&amp;b=2" timeout="8000" theme="dark" auto-height=""></mat-frame>');
});

test('loading the core library on the server does not throw', async () => {
  const core = (await import('../../matframe.js')).default;
  assert.equal(typeof core.child.init, 'function');
});
