# Changelog

## 0.1.1 — 2026-12-01

Changes suggested by the r/javascript community. Thanks!

- **Cancellation:** `request(method, args, { signal, timeout })` on both sides. Aborting rejects with `AbortError`, tells the other side, and the handler's `this.signal` aborts. Reloading or removing the frame aborts everything pending.
- **Origin allowlists:** `origin` accepts several origins; `expose(handlers, { origins })` restricts single methods; the child accepts `init({ parentOrigins: [...] })`.
- **Clearer fallback:** `mf-error` now has a `reason`: `timeout` (never loaded) or `no-handshake` (loaded but never answered, usually blocked or not using MatFrame). New `handshake-grace` attribute and `errorReason` property. A late handshake recovers the frame.
- Console warning when `origin` is set but the sandbox gives the child the opaque `"null"` origin.
- Handlers receive `this.signal`, `this.origin` and, on the parent, `this.frame`.
- Honest positioning: an iframe wrapper for embeds you control, not a replacement for every iframe.

## 0.1.0 — 2026-11-29

First release.

- `<mat-frame>` web component with auto-height, lazy loading, skeleton, handshake and fallback
- Promise-based `call()` / `expose()` in both directions, events, timeouts
- Sandbox presets and origin filtering
- Theme sync to the child
- Translatable UI strings (`MatFrame.strings`)
