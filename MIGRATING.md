# Migrating from iframe-resizer

MatFrame covers the most common iframe-resizer setup: **vertical auto-height plus messages between parent and child**. It also adds things iframe-resizer doesn't do (Promise calls with cancellation, per-method origin allowlists, a fallback when the child never answers, lazy loading with a skeleton) under the MIT license.

It is **not** a drop-in replacement. Read [What MatFrame doesn't do](#what-matframe-doesnt-do) first: if you rely on one of those features, stay on iframe-resizer.

Both libraries need a script in the child page, so a migration touches both sides.

## 1. The child page

```html
<!-- before: iframe-resizer v4 -->
<script src="iframeResizer.contentWindow.min.js"></script>
<!-- before: iframe-resizer v5 -->
<script src="https://cdn.jsdelivr.net/npm/@iframe-resizer/child"></script>

<!-- after -->
<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.min.js"></script>
<script>MatFrame.child.init({ parentOrigins: ['https://your-site.com'] });</script>
```

## 2. The parent page

```html
<!-- before -->
<iframe id="widget" src="https://widget.example.com"></iframe>
<script>
  iFrameResize({ checkOrigin: ['https://widget.example.com'], minHeight: 200 }, '#widget'); // v4 (v5: iframeResize + license)
</script>

<!-- after -->
<mat-frame id="widget" src="https://widget.example.com"
  auto-height min-height="200"
  origin="https://widget.example.com" sandbox="trusted"></mat-frame>
```

`sandbox="trusted"` is needed for `origin` to match: without `allow-same-origin` the child's origin is `"null"`. Or drop `origin` and keep the default sandbox.

## 3. React

```jsx
// before
import IframeResizer from '@iframe-resizer/react';
<IframeResizer src={url} checkOrigin={[origin]} onResized={({ height }) => log(height)} />

// after
import { MatFrame } from 'matframe/react';
<MatFrame src={url} autoHeight origin={origin} sandbox="trusted" onResize={({ height }) => log(height)} />
```

## Option and API mapping

| iframe-resizer | MatFrame |
|---|---|
| `iFrameResize(options, selector)` / `iframeResize(...)` | `<mat-frame auto-height ...>` |
| `checkOrigin: [urls]` | `origin="url url"` on the parent, `parentOrigins` in the child |
| `checkOrigin: false` | leave `origin` out |
| `minHeight` / `maxHeight` | `min-height` / `max-height` |
| `direction: 'vertical'` (v5), `sizeHeight` (v4) | `auto-height` |
| `onResized({ iframe, height, width, type })` | `mf-resize` event, `detail.height` (React: `onResize`) |
| Child → parent: `parentIFrame.sendMessage(msg)` (v4), `parentIframe.sendMessage(msg)` (v5) | `MatFrame.child.emit('name', data)` |
| Parent: `onMessage({ iframe, message })` (v5), `messageCallback` (v4) | `mf-message` event, `detail.name` / `detail.data` (React: `onMessage`) |
| Parent → child: `iframe.iFrameResizer.sendMessage(msg)` (v4), `iframe.iframeResizer.sendMessage(msg)` (v5) | `frame.emit('name', data)` |
| Child: `onMessage(message)` | `MatFrame.child.on('name', (data) => …)` |
| Child `onReady` | `mf-ready` event on the parent (React: `onReady`); the child is ready when `init()` runs |
| `license` (v5) | not needed: MIT |
| Request/response over messages you correlate yourself | `await frame.call('method', ...args)` and `MatFrame.child.expose({ method })` |

## What MatFrame doesn't do

- **Width resizing** (`direction: 'horizontal'` / `sizeWidth`). MatFrame only sizes height.
- **In-page links** (`inPageLinks`) and **scrolling the parent from the child** (`parentIframe.scrollTo`, `scrollToOffset`, `moveToAnchor`).
- **Page info** from the parent (`getPageInfo`, `getParentProps`).
- **Custom size calculation** (`heightCalculationMethod`, `tolerance`, `offsetSize`). MatFrame measures the child's `<html>` box.
- **Very old browsers.** MatFrame needs Custom Elements, Shadow DOM and ResizeObserver.

You can usually replace the scroll helpers with a small exposed method, for example `frame.expose({ scrollTo: (y) => window.scrollTo(0, y) })` called from the child with `MatFrame.child.call('scrollTo', 400)`.

## About a codemod

An automatic `npx` codemod isn't available yet. iframe-resizer is used in many shapes (plain script, jQuery plugin, v4 and v5 APIs, React/Vue/Angular wrappers, options passed through variables), and each needs a matching change in the child page that a codemod can't see. A half-correct codemod would be worse than this guide. If you'd use one, [open an issue](https://github.com/bossartemii/matframe/issues) with the setup you'd want covered.
