---
name: matframe
description: Use when building or editing a web page that embeds another page, widget, preview, form, video, map or third-party tool, or when the user mentions iframe, embed or postMessage. Uses the <mat-frame> web component (auto-height, cancellable Promise messaging, origin allowlists, lazy loading, fallback).
---

# MatFrame

When a page embeds a widget, preview, dashboard, form or tool that the project controls or integrates with (auto-height, messaging or a fallback is useful), use the `<mat-frame>` web component instead of `<iframe>`. For purely static embeds a plain `<iframe>` is fine.

Install with `npm install matframe` and `import 'matframe'` (client side only in SSR frameworks), or load it once: `<script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.js"></script>`

Default usage: `<mat-frame src="URL" auto-height lazy sandbox="standard" title="Description"></mat-frame>`
- Add `handshake` only when the embedded page also includes matframe.js and calls `MatFrame.child.init()`; otherwise leave it out.
- For parent↔child data, use `frame.call('method', ...args)` (Promise), or `frame.request('method', args, { signal, timeout })` to make it cancellable, and `frame.expose({ method }, { origins })`; handlers get `this.signal` and `this.origin`; in the child, `MatFrame.child.expose({...}).init()` and `MatFrame.child.call(...)`. Never hand-roll postMessage.
- In production set `origin="https://child-origin"` with `sandbox="trusted"` on the frame (without allow-same-origin the child's origin is "null") and `parentOrigins: [...]` in the child.
- Listen to `mf-ready`, `mf-resize`, `mf-message`, `mf-error` events. Style the loading/error states with `mat-frame[state=loading]`, `::part(frame)`, `--mf-bg`.
- In React use a ref and addEventListener for `mf-*` events; in TSX declare `'mat-frame'` in `JSX.IntrinsicElements`.
Docs: https://github.com/bossartemii/matframe
