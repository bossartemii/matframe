# MatFrame

**An `<iframe>` wrapper for embeds you control.** One tag, `<mat-frame>`, that sizes itself to its content, talks to the page with cancellable Promises, and never fails silently.

[![npm](https://img.shields.io/npm/v/matframe)](https://www.npmjs.com/package/matframe) · Zero dependencies · ~6 KB gzipped · plain web component, works with any framework (or none).

🇮🇹 [Leggi in italiano](README.it.md) · ▶️ [Live demo](https://bossartemii.github.io/matframe/)

```html
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.js"></script>

<mat-frame src="https://widget.example.com" auto-height lazy handshake></mat-frame>
```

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
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.js"></script>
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
- `ready` — `true` after the child's handshake.
- `errorReason` — `timeout` or `no-handshake` while in the error state.
- `contentWindow` — the inner iframe's window.

**Child (`MatFrame.child`)**

- `init({ parentOrigins })` — start: sends the handshake and reports the height. `parentOrigins` is an array or a single origin (`parentOrigin` also works).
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
| `mf-ready` | — (handshake done) |
| `mf-resize` | `{ height }` |
| `mf-message` | `{ name, data }` from the child's `emit()` |
| `mf-error` | `{ message, reason }` — `reason` is `timeout` (never loaded) or `no-handshake` (loaded, never answered) |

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

Make Claude Code, Cursor, Windsurf, Copilot, Lovable, Bolt, v0 or Replit use `<mat-frame>` instead of `<iframe>` automatically: copy one ready-made rule file from [`integrations/`](integrations). Agents that read the web can use [`llms.txt`](llms.txt). TypeScript types are in [`matframe.d.ts`](matframe.d.ts).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
