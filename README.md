# MatFrame

**An `<iframe>` wrapper for embeds you control.** One tag, `<mat-frame>`, that sizes itself to its content, talks to the page with cancellable Promises, and never fails silently.

[![npm](https://img.shields.io/npm/v/matframe)](https://www.npmjs.com/package/matframe) [![CI](https://github.com/bossartemii/matframe/actions/workflows/ci.yml/badge.svg)](https://github.com/bossartemii/matframe/actions/workflows/ci.yml) [![size](https://img.shields.io/bundlephobia/minzip/matframe)](https://bundlephobia.com/package/matframe) · Zero dependencies · ~5.5 KB gzipped · works with React, Vue, Angular, PHP, Svelte or plain HTML.

🇮🇹 [Leggi in italiano](README.it.md) · ▶️ [Live demo](https://bossartemii.github.io/matframe/)

```html
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js"></script>

<mat-frame src="https://widget.example.com" auto-height lazy handshake></mat-frame>
```

**What you rarely find elsewhere**

- **Cancellation across the frame.** Abort a call in the parent and the child's handler sees `this.signal` abort, so it can cancel its own `fetch()`.
- **Trust boundaries per method.** `expose({ savePayment }, { origins: ['https://checkout.example.com'] })` instead of trusting the whole iframe.
- **Fails loudly, not silently.** A versioned wire protocol ([PROTOCOL.md](PROTOCOL.md)), a fallback with a reason (`timeout`, `no-handshake`, `protocol`) and a guard that stops `100vh` resize loops.
- **MIT, one file, tested across two real origins** in CI, with React, Vue, Angular and PHP support and [rule files for AI coding tools](integrations).

## Every claim is tested

Each line below is a browser test that runs on every push, across two real origins, against the source build, the minified build and both mixed together.

| Claim | Test |
|---|---|
| Auto-height grows **and shrinks**, across origins | [`auto-height follows the content`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs), [`auto-height also shrinks`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Abort in the parent cancels the child's handler | [`parent can abort a call and the child handler sees it`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Abort in the child cancels the parent's handler | [`child can abort a call to the parent`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Per-method origin allowlists are enforced | [`child can call the parent, per-method origins are enforced`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Errors keep name, code and data | [`errors keep name, message, code and data`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Non-cloneable values fail fast instead of hanging | [`values that cannot be cloned reject clearly`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Slow, silent and X-Frame-Options-blocked pages get the right fallback | [`fallback reasons: slow vs loaded-but-silent vs blocked`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| A slow app is not mistaken for a blocked one | [`two-stage handshake`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| A 100vh feedback loop is stopped | [`a 100vh feedback loop is stopped`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| An incompatible protocol fails loudly | [`an incompatible child protocol fails loudly`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/core.spec.mjs) |
| Server-rendered skeleton shows before JavaScript | [`skeleton and height are there before JavaScript`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/extras.spec.mjs) |
| React props, events, ref and SSR | [`react.spec.mjs`](https://github.com/bossartemii/matframe/blob/main/tests/e2e/react.spec.mjs), [`react-ssr.test.mjs`](https://github.com/bossartemii/matframe/blob/main/tests/unit/react-ssr.test.mjs) |
| Typed calls reject wrong names and arguments | [`types/check.ts`](https://github.com/bossartemii/matframe/blob/main/tests/types/check.ts) |
| Core, wrappers, PHP and docs never drift apart | [`schema.test.mjs`](https://github.com/bossartemii/matframe/blob/main/tests/unit/schema.test.mjs) |
| PHP output is escaped | [`php/run.php`](https://github.com/bossartemii/matframe/blob/main/tests/php/run.php) |

## When to use it (and when not)

Use MatFrame for embeds where you control or integrate with both sides: widgets, previews, dashboards, checkout or chat panels. That's where you keep rewriting height syncing, postMessage glue and a fallback state.

For static embedding (documentation frames, a third-party page you just display) a plain `<iframe>` is simpler and the right tool.

## Why

| | `<iframe>` | `<mat-frame>` |
|---|---|---|
| Height | Fixed: scrollbars or empty space | Follows the content, even cross-origin |
| Communication | Raw `postMessage`, no replies | `call()` with Promises both ways, events, timeouts, `AbortSignal` |
| Errors and blocks | Blank box, no signal | Handshake and timeout, fallback with Retry and Open in new tab, and a reason: slow or never answered |
| Loading | `loading="lazy"` with no visible state | Lazy with a skeleton and a `state` attribute for CSS |
| Security | Write `sandbox` by hand | `strict` / `standard` / `trusted` presets, origin allowlists per frame and per method |
| Theme | Content knows nothing about the page | Light/dark theme synced into the child |

## Compared with iframe-resizer and Penpal

Today the same result usually takes [iframe-resizer](https://iframe-resizer.com) for height, [Penpal](https://github.com/Aaronius/penpal) for messaging, and your own loader and fallback.

| Need | iframe-resizer + Penpal + custom code | MatFrame |
|---|---|---|
| Auto-height across origins | iframe-resizer (parent + child script) | Built in (child script) |
| Promise RPC both ways | Penpal | Built in, with `AbortSignal` and per-call timeouts |
| Blocked or silent page fallback | Write it yourself | Built in: Retry, Open in new tab, reason |
| Lazy load, skeleton, state for CSS | Write it yourself | Built in |
| Origin allowlists | Per connection | Per frame and per method |
| License | iframe-resizer v5: GPL-3.0 or paid commercial license · Penpal: MIT | MIT |

Migrating? See [MIGRATING.md](MIGRATING.md) for an option-by-option mapping and an honest list of what MatFrame doesn't do.

To be fair: iframe-resizer is far more mature (width resizing, many options, years in production), and Penpal also talks to workers and windows. If you need those, use them. MatFrame is for when you want one small MIT tag that handles the whole embed.

## Install

**npm**

```bash
npm install matframe
```

```js
import 'matframe'; // registers <mat-frame> and window.MatFrame
```

In SSR frameworks (Next.js, Nuxt, SvelteKit) import it on the client only, for example inside `useEffect` or `onMount`.

**CDN**

```html
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js"></script>
```

**Download** — copy [`matframe.js`](matframe.js) into your project and include it with a `<script>` tag.

The same file is used on both sides: the parent page (which shows `<mat-frame>`) and the embedded page (which calls `MatFrame.child.init()`).

## Usage

### Parent page

```html
<mat-frame id="w"
  src="https://widget.example.com"
  origin="https://widget.example.com"
  auto-height lazy handshake
  sandbox="trusted" theme="dark" timeout="8000"></mat-frame>

<script>
  const w = document.getElementById('w');

  // functions the child can call
  w.expose({ save: (data) => api.save(data) });

  w.addEventListener('mf-ready', async () => {
    const info = await w.call('getInfo'); // Promise
    console.log(info);
  });
</script>
```

### Embedded page (child)

```html
<script src="matframe.js"></script>
<script>
  MatFrame.child
    .expose({ getInfo: () => ({ users: 42 }) })
    .onTheme((theme) => console.log('theme is now', theme))
    .init({ parentOrigins: ['https://your-site.com'] });

  // call the parent
  MatFrame.child.call('save', { name: 'Dima' }).then(console.log);
</script>
```

A complete runnable example is in [`examples/basic`](examples/basic).

## Frameworks

MatFrame is a standard custom element, so it works anywhere HTML works. For the most common stacks there are ready-made wrappers.

### React

```jsx
import { MatFrame } from 'matframe/react';
import { useMemo, useRef } from 'react';

export function Widget() {
  const frame = useRef(null);
  const handlers = useMemo(() => ({ save: (data) => api.save(data) }), []);

  return (
    <MatFrame
      ref={frame}
      src="https://widget.example.com"
      autoHeight
      lazy
      handshake
      theme="dark"
      handlers={handlers}
      onReady={async () => console.log(await frame.current.call('getInfo'))}
      onResize={({ height }) => console.log(height)}
      onError={({ reason }) => console.warn(reason)}
    />
  );
}
```

Works with React 17, 18 and 19 and with server-side rendering (it ships with `'use client'` for the Next.js App Router). `ref.current` is the `<mat-frame>` element, so `call`, `request`, `emit` and `reload` are all available. Memoize `handlers` with `useMemo`.

### Vue 3

```vue
<script setup>
import { ref } from 'vue';
import { MatFrame } from 'matframe/vue';

const frame = ref();
const handlers = { save: (data) => api.save(data) };
async function onReady() { console.log(await frame.value.call('getInfo')); }
</script>

<template>
  <MatFrame ref="frame" src="https://widget.example.com" auto-height lazy handshake theme="dark"
    :handlers="handlers" @ready="onReady" @resize="({ height }) => console.log(height)" />
</template>
```

Events: `@state`, `@load`, `@ready`, `@resize`, `@message`, `@error`. To register it globally: `app.use(MatFramePlugin)`.

If you prefer the raw `<mat-frame>` tag in Vue templates, tell Vue it's a custom element: `compilerOptions: { isCustomElement: (tag) => tag === 'mat-frame' }` in your Vite Vue plugin options.

### Angular

```ts
// main.ts
import 'matframe';
```

```ts
@Component({
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<mat-frame #frame [attr.src]="url" auto-height handshake (mf-ready)="onReady()"></mat-frame>`
})
export class WidgetComponent {
  @ViewChild('frame', { static: true }) frame!: ElementRef<MatFrameElement>;
  async onReady() { console.log(await this.frame.nativeElement.call('getInfo')); }
}
```

Bind with `[attr.src]`, `[attr.theme]` and so on: MatFrame reads attributes, not properties. Events use their DOM names: `(mf-ready)`, `(mf-resize)`, `(mf-error)`. A complete example is in [`integrations/angular`](integrations/angular/mat-frame-example.component.ts).

### PHP

```bash
composer require bossartemii/matframe
```

```php
use MatFrame\MatFrame;

echo MatFrame::script();
echo MatFrame::tag('https://widget.example.com', ['auto-height' => true, 'lazy' => true, 'theme' => 'dark']);

// In the embedded page:
echo MatFrame::child(['https://your-site.com']);
```

Every value is escaped. `true` prints a bare attribute, `false` and `null` leave it out, arrays (like `origin`) are joined with spaces. Works with Laravel, Symfony, WordPress or plain PHP 7.4+.

### Svelte, Solid, Astro, plain HTML

These frameworks pass attributes and DOM events to custom elements natively, so no wrapper is needed:

```svelte
<!-- Svelte 5 -->
<script> import 'matframe'; </script>
<mat-frame src={url} auto-height onmf-ready={() => console.log('ready')}></mat-frame>
```

```jsx
// Solid
import 'matframe';
// Solid sets properties on custom elements by default; MatFrame reads attributes, so use attr:
<mat-frame attr:src={url} attr:auto-height="" on:mf-ready={() => console.log('ready')} />
```

```astro
---
// Astro: server-render the skeleton, hydrate in the browser
import { renderMatFrame } from 'matframe/server';
---
<Fragment set:html={renderMatFrame({ src: url, autoHeight: true, height: 240 })} />
<script>import 'matframe';</script>
```

## Recipes

**Chat or support widget.** Let the widget grow with the conversation, and open it from your own button:

```js
const chat = document.querySelector('mat-frame#chat');
document.querySelector('#help').onclick = () => chat.emit('open', { user: currentUser.name });
chat.addEventListener('mf-message', (e) => { if (e.detail.name === 'unread') badge.textContent = e.detail.data; });
```

**Checkout or payment step.** Only the checkout origin may report a payment, and slow calls can be cancelled when the user leaves:

```js
frame.expose({ paid: (order) => showReceipt(order) }, { origins: ['https://checkout.example.com'] });
const ctrl = new AbortController();
leaveButton.onclick = () => ctrl.abort();
const quote = await frame.request('getQuote', [cartId], { signal: ctrl.signal, timeout: 5000 });
```

**Live preview (CMS, email builder, docs).** Send the draft into the preview and let it size itself:

```html
<mat-frame id="preview" src="/preview.html" auto-height sandbox="strict"></mat-frame>
<script>
  editor.on('change', (html) => preview.emit('render', html));
</script>
```

**Third-party embed you don't control.** No child script and no `handshake` (it would never arrive): you still get lazy loading, a skeleton, and a fallback with *Open in new tab* if the page doesn't load in time. A page that refuses to be framed can't be detected without the child script, see [Limits](#limits-honestly).

```html
<mat-frame src="https://example.com/embed" lazy timeout="8000"></mat-frame>
```

## Attributes

| Attribute | Default | What it does |
|---|---|---|
| `src` / `srcdoc` | — | Content to load, as on `<iframe>`. Changing it reloads. |
| `auto-height` | off | Resize to the content height. |
| `min-height` / `max-height` | — | Limits for `auto-height`, in px. |
| `lazy` | off | Start loading when the frame is near the viewport. |
| `lazy-margin` | `200px` | How early `lazy` starts. |
| `handshake` | off | Wait for the child's `init()`; show the fallback if it never arrives. |
| `timeout` | `10000` | Milliseconds to wait for the document to load before the fallback (reason `timeout`). |
| `handshake-grace` | `2000` | With `handshake`: milliseconds after `load` to wait for `init()` before the fallback (reason `no-handshake`). |
| `ready-timeout` | `15000` | When the child uses `init({ deferReady: true })`: milliseconds to wait for `MatFrame.child.ready()`. |
| `sandbox` | `standard` | `strict`, `standard`, `trusted`, `none`, or a raw sandbox string. |
| `origin` | `*` | One or more allowed child origins, space-separated. Messages from others are dropped. **Set it in production.** |
| `theme` | — | Sent to the child; sets `data-theme` on its `<html>`. |
| `call-timeout` | `5000` | Default milliseconds before `call()` / `request()` rejects. |
| `title`, `allow`, `referrerpolicy` | — | Passed to the inner iframe. |

Sandbox presets:

- `strict` → `allow-scripts`
- `standard` → `allow-scripts allow-forms allow-popups allow-modals`
- `trusted` → `standard` + `allow-same-origin allow-downloads`

To use `origin`, the child needs `allow-same-origin` (use `trusted`). Without it the browser gives the child the opaque origin `"null"`, so a real origin can never match; MatFrame warns in the console. `allow-scripts` + `allow-same-origin` is safe for content from **another** origin; never combine them for same-origin content you don't trust.

## JavaScript API

**Element (`<mat-frame>`)**

- `call(method, ...args)` → `Promise` — call a function exposed by the child.
- `request(method, args, { signal, timeout })` → `Promise` — same, with an `AbortSignal` and a per-call timeout (`0` = none).
- `expose({ name: fn }, { origins })` — let the child call these functions (they may be async). `origins` limits which child origins may call them.
- `emit(name, data)` — send an event to the child.
- `reload()` — reload the content.
- `state` — `idle`, `loading`, `ready` or `error` (also mirrored as an attribute).
- `ready` — `true` once the child is connected and ready (after `MatFrame.child.ready()` if it deferred).
- `connected` — `true` as soon as the child said hello: calls already work.
- `errorReason` — `timeout` or `no-handshake` while in the error state.
- `contentWindow` — the inner iframe's window.

**Child (`MatFrame.child`)**

- `init({ parentOrigins, deferReady })` — start: sends the handshake and reports the height. `parentOrigins` is an array or a single origin (`parentOrigin` also works). With `deferReady: true` the frame stays on the skeleton until you call `ready()`.
- `ready()` — with `deferReady`: the page is ready to be shown.
- `expose({ name: fn }, { origins })`, `call(method, ...args)`, `request(method, args, { signal, timeout })`, `emit(name, data)`
- `on(name, fn)` — receive events sent with the parent's `emit()`.
- `onTheme(fn)` — run when the parent's `theme` changes.

**Inside a handler**, on either side, `this` gives you:

- `this.signal` — an `AbortSignal` that fires when the caller aborts, times out, or the frame reloads or is removed.
- `this.origin` — the caller's origin.
- `this.frame` — the `<mat-frame>` element (parent side only).

### Cancellation

```js
const ctrl = new AbortController();
const result = frame.request('search', [query], { signal: ctrl.signal, timeout: 3000 });
ctrl.abort(); // rejects with AbortError; the child's handler sees this.signal abort

// in the child
MatFrame.child.expose({
  search(q) {
    return fetch('/api?q=' + q, { signal: this.signal }).then((r) => r.json());
  }
});
```

A cancelled call never resolves later: a result that arrives after the abort is ignored.

### Trust boundaries per method

```js
frame.expose({ getTheme: () => 'dark' });                                 // any allowed origin
frame.expose({ savePayment: (p) => pay(p) }, { origins: ['https://checkout.example.com'] });
```

Calls from other origins reject with `Origin not allowed to call "savePayment"`.

## Events

All events bubble and cross shadow DOM.

| Event | `detail` |
|---|---|
| `mf-state` | `{ state }` |
| `mf-load` | — |
| `mf-connect` | — (child said hello but deferred being ready; calls work) |
| `mf-ready` | — (child connected and ready) |
| `mf-resize` | `{ height }` |
| `mf-message` | `{ name, data }` from the child's `emit()` |
| `mf-error` | `{ message, reason }` — `reason` is `timeout` (never loaded), `no-handshake` (loaded, never answered) or `protocol` (incompatible MatFrame version in the child) |
| `mf-resize-loop` | `{ height }` — auto-height stopped because the child grows with the frame (see below) |

### Errors and values

Errors thrown in a handler reach the caller with their `name`, `message`, `code` and `data` (and `remote: true`):

```js
// child
MatFrame.child.expose({ save(form) { const e = new Error('Email is invalid'); e.code = 'E_BAD'; e.data = { field: 'email' }; throw e; } });
// parent
try { await frame.call('save', form); } catch (e) { if (e.code === 'E_BAD') highlight(e.data.field); }
```

Arguments and results are copied with structured clone: plain data, `Date`, `Map`, `Set`, `Blob` and typed arrays work; **functions, DOM nodes and class instances don't**. Such a call rejects right away with `DataCloneError` instead of hanging.

Default timeouts: 5 s for parent calls (`call-timeout`), 10 s for child calls. Override per call with `request(method, args, { timeout })`.

The full message format is documented in [PROTOCOL.md](PROTOCOL.md). It is versioned: a parent and a child with incompatible protocol versions fail with reason `protocol` instead of half-working.

### Slow apps: two-stage handshake

`handshake` can't tell a blocked page from an app whose JavaScript is still loading: both are silent. If your child is a heavy app, load MatFrame early and say when you're ready:

```html
<head>
  <script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js"></script>
  <script>MatFrame.child.init({ parentOrigins: ['https://your-site.com'], deferReady: true });</script>
</head>
<!-- ...later, when your app has rendered: -->
<script>MatFrame.child.ready();</script>
```

The parent stops the "blocked" timer as soon as the hello arrives (`mf-connect`), keeps the skeleton up, and shows the page on `ready()` (`mf-ready`). Calls already work in between. If `ready()` never comes, the fallback appears after `ready-timeout`.

### TypeScript: typed calls

Describe each side's API once; calls, arguments, results and handlers are checked at compile time. Types only, zero bytes at runtime.

```ts
import type { MatFrameElement, MatFrameChild } from 'matframe';

interface ChildAPI  { getInfo(id: string): Promise<{ users: number }> }
interface ParentAPI { save(data: { name: string }): void }

const frame = document.querySelector('mat-frame') as MatFrameElement<ChildAPI, ParentAPI>;
const info = await frame.call('getInfo', 'abc');     // info.users is a number
frame.expose({ save(data) { console.log(data.name); } });
// frame.call('getInfo', 42)                          // compile error

const child = MatFrame.child as MatFrameChild<ParentAPI, ChildAPI>;
child.expose({ getInfo: async (id) => ({ users: id.length }) }).init();
```

Without type arguments everything stays untyped, as before.

### Server rendering (no blank space before JavaScript)

Render the frame on the server with a declarative shadow root: the skeleton is drawn and the height reserved before any JavaScript runs, then the element takes over.

```js
import { renderMatFrame } from 'matframe/server';

const html = renderMatFrame({ src: 'https://widget.example.com', autoHeight: true, lazy: true, height: 240 });
```

Works in Node, Deno, Bun and edge runtimes, with any template engine. In PHP: `MatFrame::tag($url, ['auto-height' => true, 'ssr' => true, 'height' => 240])`. Both produce byte-identical skeletons (checked by a test).

### Devtools: see the protocol live

Add `debug` to a frame and load the overlay in development:

```html
<mat-frame debug src="..."></mat-frame>
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.devtools.js"></script>
<!-- or: import 'matframe/devtools' -->
```

A panel lists every message in and out, queued calls, **dropped messages with the reason** (wrong origin, wrong protocol), state changes and fallbacks. Click a row for the full message. Frames without `debug` stay silent, and the overlay is a separate file, so it never ships to production by accident. Without the overlay, `debug` frames fire `mf-trace` events you can log yourself.

### Editor support

The package ships a [Custom Elements Manifest](https://custom-elements-manifest.open-wc.org/) (`custom-elements.json`) that Storybook, documentation tools and framework wrapper generators read, and VS Code HTML data for autocomplete of `<mat-frame>` attributes:

```json
// .vscode/settings.json
{ "html.customData": ["./node_modules/matframe/vscode.html-custom-data.json"] }
```

Both are generated from one schema, and a test fails if the core, a wrapper, the PHP helper or the types miss an attribute or event.

### Auto-height details

- The frame grows **and shrinks** with the child's document. The child measures at most once per animation frame and only reports real changes.
- **Feedback loops are caught.** A child sized to its own viewport (`min-height: 100vh` plus a margin) would grow forever. If the frame keeps growing for 40 steps and more than three screens without a `max-height`, auto-height stops, warns in the console and fires `mf-resize-loop`. Fix the child's CSS or set `max-height`.
- Frames scrolled out of view may pause rendering in some browsers; their height catches up when they become visible.

## Console messages

Every warning starts with `[matframe]` and a stable code, so you can search for it.

| Code | Meaning | Fix |
|---|---|---|
| `MF-ORIGIN` | A message came from an origin that isn't in `origin` (parent) or `parentOrigins` (child), and was ignored. The message says which origin was expected and which one arrived. | Add the real origin, or check that the frame loads the page you think it loads. `got null` means the child is sandboxed without `allow-same-origin`. |
| `MF-SANDBOX` | `origin` is set, but the sandbox gives the child the opaque `"null"` origin, so it can never match. | Use `sandbox="trusted"` for cross-origin content, or drop `origin`. |
| `MF-PROTOCOL` | Parent and child speak different protocol versions. | Use the same MatFrame major version on both sides. |
| `MF-LOOP` | Auto-height stopped because the child grows with the frame. | Remove `height: 100vh` plus margins in the child, or set `max-height`. |

Each warning is printed once per frame and origin, with a link back to this table.

## Styling

```css
mat-frame { --mf-bg: #f1f3f5; --mf-ink: #111; --mf-radius: 12px; }
mat-frame[state="loading"] { opacity: .8; }
mat-frame::part(frame) { /* the inner iframe */ }
mat-frame::part(skeleton) { }
mat-frame::part(error) { }
```

## Translating the texts

The fallback and error texts are in English. Change them once for the whole page:

```js
Object.assign(MatFrame.strings, {
  retry: 'Riprova',
  open: 'Apri in nuova scheda ↗',
  noReply: 'Il contenuto si è caricato ma non ha risposto.',
  slow: 'Il caricamento sta impiegando troppo.'
});
```

## Limits (honestly)

- **Cross-origin auto-height and messaging need the child's cooperation.** The embedded page must include `matframe.js` and call `MatFrame.child.init()`. Browsers do not let any script measure or control another site's page, by design. Same-origin content (with `sandbox="trusted"` or `none`) is resized without the child script.
- **A blocked page cannot be told apart from an incompatible one.** Browsers still fire `load` for pages refused by `X-Frame-Options` or CSP `frame-ancestors`, and give no error you can read. With `handshake`, MatFrame separates two cases it *can* observe: the document never loaded (`timeout`, usually slow) and it loaded but never answered (`no-handshake`: blocked, or not using MatFrame). Both show *Retry* and *Open in new tab*. If a slow child answers late, the frame recovers by itself.
- `origin` defaults to `*` so the demo works out of the box. In production, set `origin` on the parent and `parentOrigins` in the child.

## Browser support

Current Chrome, Edge, Firefox and Safari (Custom Elements, Shadow DOM, ResizeObserver, IntersectionObserver).

## Use with AI coding tools

**Claude Code plugin:** two commands and Claude reaches for `<mat-frame>` whenever you ask for an embed.

```bash
claude plugin marketplace add bossartemii/matframe
claude plugin install matframe@matframe
```

**Any agent (Claude Code, Codex, Cursor, Gemini CLI…):** add this line to your `CLAUDE.md` or `AGENTS.md`:

```md
- For iframe embeds (widgets, previews, dashboards), use `<mat-frame>` from `npm i matframe` instead of hand-written iframe + postMessage code. Docs: https://bossartemii.github.io/matframe/llms.txt
```


Make Claude Code, Cursor, Windsurf, Copilot, Lovable, Bolt, v0 or Replit use `<mat-frame>` instead of `<iframe>` automatically: copy one ready-made rule file from [`integrations/`](integrations). Agents that read the web can use [`llms.txt`](llms.txt). TypeScript types are in [`matframe.d.ts`](matframe.d.ts).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## Embed architecture reviews

Building an embeddable widget for other people's sites and fighting CSP, Safari or resize issues? I offer paid embed architecture reviews and integration help: [companyardim@gmail.com](mailto:companyardim@gmail.com).

## License

[MIT](LICENSE)
