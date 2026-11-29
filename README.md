# MatFrame

**A better `<iframe>`.** One tag, `<mat-frame>`, that sizes itself to its content, talks to the page with Promises, and never fails silently.

Zero dependencies · ~4 KB gzipped · plain web component, works with any framework (or none).

🇮🇹 [Leggi in italiano](README.it.md) · ▶️ [Live demo](https://bossartemii.github.io/matframe/)

```html
<script src="https://cdn.jsdelivr.net/gh/bossartemii/matframe@0.1.0/matframe.js"></script>

<mat-frame src="https://widget.example.com" auto-height lazy handshake></mat-frame>
```

## Why

| | `<iframe>` | `<mat-frame>` |
|---|---|---|
| Height | Fixed: scrollbars or empty space | Follows the content, even cross-origin |
| Communication | Raw `postMessage`, no replies | `call()` with Promises both ways, events, timeouts |
| Errors and blocks | Blank box, no signal | Handshake, timeout, fallback with Retry and Open in new tab |
| Loading | `loading="lazy"` with no visible state | Lazy with a skeleton and a `state` attribute for CSS |
| Security | Write `sandbox` by hand | `strict` / `standard` / `trusted` presets and origin filtering |
| Theme | Content knows nothing about the page | Light/dark theme synced into the child |

## Install

**CDN**

```html
<script src="https://cdn.jsdelivr.net/gh/bossartemii/matframe@0.1.0/matframe.js"></script>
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
  sandbox="standard" theme="dark" timeout="8000"></mat-frame>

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
    .init({ parentOrigin: 'https://your-site.com' });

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
| `timeout` | `10000` | Milliseconds before the fallback appears. |
| `sandbox` | `standard` | `strict`, `standard`, `trusted`, `none`, or a raw sandbox string. |
| `origin` | `*` | Only accept messages from this origin, and send only to it. **Set it in production.** |
| `theme` | — | Sent to the child; sets `data-theme` on its `<html>`. |
| `call-timeout` | `5000` | Milliseconds before `call()` rejects. |
| `title`, `allow`, `referrerpolicy` | — | Passed to the inner iframe. |

Sandbox presets:

- `strict` → `allow-scripts`
- `standard` → `allow-scripts allow-forms allow-popups allow-modals`
- `trusted` → `standard` + `allow-same-origin allow-downloads`

## JavaScript API

**Element (`<mat-frame>`)**

- `call(method, ...args)` → `Promise` — call a function exposed by the child.
- `expose({ name: fn })` — let the child call these functions (they may be async).
- `emit(name, data)` — send an event to the child.
- `reload()` — reload the content.
- `state` — `idle`, `loading`, `ready` or `error` (also mirrored as an attribute).
- `ready` — `true` after the child's handshake.
- `contentWindow` — the inner iframe's window.

**Child (`MatFrame.child`)**

- `init({ parentOrigin })` — start: sends the handshake and reports the height.
- `expose({ name: fn })`, `call(method, ...args)`, `emit(name, data)`
- `on(name, fn)` — receive events sent with the parent's `emit()`.
- `onTheme(fn)` — run when the parent's `theme` changes.

## Events

All events bubble and cross shadow DOM.

| Event | `detail` |
|---|---|
| `mf-state` | `{ state }` |
| `mf-load` | — |
| `mf-ready` | — (handshake done) |
| `mf-resize` | `{ height }` |
| `mf-message` | `{ name, data }` from the child's `emit()` |
| `mf-error` | `{ message }` |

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
  noReply: 'Il contenuto non ha risposto in tempo.',
  slow: 'Il caricamento sta impiegando troppo.'
});
```

## Limits (honestly)

- **Cross-origin auto-height and messaging need the child's cooperation.** The embedded page must include `matframe.js` and call `MatFrame.child.init()`. Browsers do not let any script measure or control another site's page, by design. Same-origin content (with `sandbox="trusted"` or `none`) is resized without the child script.
- **A site that refuses to be framed** (`X-Frame-Options`, CSP `frame-ancestors`) still refuses. MatFrame cannot bypass that; with `handshake` it detects that the child never answered and shows the fallback with an *Open in new tab* link.
- `origin` defaults to `*` so the demo works out of the box. In production, set `origin` on the parent and `parentOrigin` in the child.

## Browser support

Current Chrome, Edge, Firefox and Safari (Custom Elements, Shadow DOM, ResizeObserver, IntersectionObserver).

## Use with AI coding tools

Make Claude Code, Cursor, Windsurf, Copilot, Lovable, Bolt, v0 or Replit use `<mat-frame>` instead of `<iframe>` automatically: copy one ready-made rule file from [`integrations/`](integrations). Agents that read the web can use [`llms.txt`](llms.txt). TypeScript types are in [`matframe.d.ts`](matframe.d.ts).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
