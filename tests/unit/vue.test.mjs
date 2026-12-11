import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./vue-loader.mjs', import.meta.url);
const { hooks } = await import('./vue-stub.mjs');
const { MatFrame, MatFramePlugin } = await import('../../vue/index.mjs');

function mount(extra) {
  const props = {};
  for (const k in MatFrame.props) props[k] = MatFrame.props[k].default;
  Object.assign(props, extra);
  let exposed; const emitted = [];
  const render = MatFrame.setup(props, { emit: (...a) => emitted.push(a), expose: (o) => { exposed = o; } });
  const vnode = render();
  const listeners = {}; const calls = [];
  vnode.attrs.ref.value = {
    state: 'loading', ready: false,
    addEventListener: (e, f) => { listeners[e] = f; },
    removeEventListener: (e) => { delete listeners[e]; },
    expose: (h, o) => calls.push([Object.keys(h), o]),
    call: (...a) => Promise.resolve(a)
  };
  return { vnode, emitted, listeners, calls, get exposed() { return exposed; } };
}

test('renders <mat-frame> with kebab-case attributes and only true flags', () => {
  const { vnode } = mount({ src: 'https://x.com', autoHeight: true, lazy: false, theme: 'dark', timeout: 8000 });
  assert.equal(vnode.tag, 'mat-frame');
  const { ref, ...attrs } = vnode.attrs;
  assert.deepEqual(attrs, { src: 'https://x.com', timeout: '8000', theme: 'dark', 'auto-height': '' });
});

test('emits events, reports the initial state, registers handlers and cleans up', async () => {
  hooks.mounted.length = 0; hooks.unmount.length = 0;
  const m = mount({ src: 'https://x.com', handlers: { a() {} }, handlerOrigins: ['https://o.com'] });
  hooks.mounted.forEach((f) => f());
  assert.deepEqual(m.emitted[0].slice(0, 2), ['state', { state: 'loading' }]);
  m.listeners['mf-ready']({ detail: {} });
  m.listeners['mf-resize']({ detail: { height: 120 } });
  assert.deepEqual(m.emitted.slice(1).map((e) => [e[0], e[1]]), [['ready', {}], ['resize', { height: 120 }]]);
  assert.deepEqual(m.calls, [[['a'], { origins: ['https://o.com'] }]]);
  assert.deepEqual(await m.exposed.call('getInfo', 1), ['getInfo', 1]);
  hooks.unmount.forEach((f) => f());
  assert.equal(Object.keys(m.listeners).length, 0);
});

test('declares all events and the plugin registers the component', () => {
  assert.deepEqual(MatFrame.emits, ['state', 'load', 'ready', 'resize', 'message', 'error', 'connect', 'resize-loop', 'trace']);
  let name; MatFramePlugin.install({ component: (n) => { name = n; } });
  assert.equal(name, 'MatFrame');
});
