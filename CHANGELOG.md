# Changelog

## 0.1.7 — 2026-12-11

- **Claude Code plugin:** `claude plugin marketplace add bossartemii/matframe` then `claude plugin install matframe@matframe`. Validated and install-tested with the Claude Code CLI.
- **Coded console messages:** `[matframe] MF-ORIGIN`, `MF-SANDBOX`, `MF-PROTOCOL`, `MF-LOOP`, each with expected vs received values and a link to the docs. Origin mismatches are now reported (once per frame and origin) instead of being ignored silently.
- **Demo:** a "Show the protocol" button opens the devtools overlay on the main frame.
- `MatFrameDevtools.close()`; README snippet for `CLAUDE.md` / `AGENTS.md`; broader npm keywords.

## 0.1.6 — 2026-12-11

- **Server rendering:** `import { renderMatFrame } from 'matframe/server'` and PHP `'ssr' => true` render a declarative shadow root, so the skeleton and height are there before JavaScript. The element adopts it on upgrade.
- **Devtools overlay:** add `debug` to a frame and load `matframe/devtools` to see every message in and out, queued calls and dropped messages with the reason. New `mf-trace` event.
- **One schema for the public surface:** generates `custom-elements.json` and VS Code HTML data; a test fails if the core, a wrapper, PHP or the types miss an attribute or event (it immediately caught a missing `mf-trace` type).
- **Fixes:** loading the library in ESM-transformed server code no longer crashes (it touched `this`); non-ASCII text is escaped so it survives servers that don't declare UTF-8.
- React/Vue: `debug`, `readyTimeout`, `onConnect`, `onResizeLoop`, `onTrace`.
- `MIGRATING.md`: option-by-option guide from iframe-resizer, with what MatFrame doesn't do.
- README: every claim links to the test that proves it.

## 0.1.5 — 2026-12-11

- **Two-stage handshake:** `MatFrame.child.init({ deferReady: true })` says hello early and `MatFrame.child.ready()` shows the page later, so slow apps are never mistaken for blocked ones. New `mf-connect` event, `connected` property and `ready-timeout` attribute.
- **Typed calls in TypeScript:** `MatFrameElement<ChildAPI, ParentAPI>` and `MatFrameChild<ParentAPI, ChildAPI>` check method names, arguments, results and handlers at compile time. Untyped code is unchanged. Type tests run in CI.
- **Demo and README:** honest explanation of how blocked pages are detected, exact sandbox flags per preset with the same-origin warning, comparison with iframe-resizer and Penpal, install command up front.

## 0.1.4 — 2026-12-11

Hardening after external code reviews.

- **Errors cross the boundary intact:** handler errors keep `name`, `message`, `code` and `data` (plus `remote: true`) instead of becoming a bare message.
- **Versioned wire protocol:** every message carries `v`; an incompatible child fails with the new reason `protocol` instead of half-working. Documented in `PROTOCOL.md`.
- **No hanging on bad values:** arguments or results that can't be structured-cloned reject immediately with `DataCloneError`.
- **Child calls time out by default** after 10 s (parent calls already did after 5 s).
- **Auto-height:** the child measures once per animation frame and only reports changes; a 100vh feedback loop is detected and stopped with a console warning and an `mf-resize-loop` event. Shrinking is now covered by tests.
- 51 browser tests (was 40).

## 0.1.3 — 2026-12-02

- **Minified build:** `matframe.min.js`, about 4.5 KB gzipped, now the CDN default (`matframe/min` in bundlers). Minified and source builds interoperate.
- **Tests and CI:** Playwright browser tests across two real origins (source, minified and mixed builds), React tests in the browser and with SSR, Vue wrapper tests, PHP tests on 7.4 to 8.3. GitHub Actions runs them on every push.
- **Fix:** React `onStateChange` and Vue `@state` now report the state the element is already in when they attach, so `loading` is never missed.
- **Demo:** side-by-side comparison with a plain `<iframe>` (height and a site that refuses to be framed) and code samples for HTML, React, Vue, Angular, PHP and the child page.
- **Repo:** `SECURITY.md`, issue and pull request templates, contributing guide, recipes in the README.

## 0.1.2 — 2026-12-02

- **React:** `import { MatFrame } from 'matframe/react'`, with props, `on*` event callbacks, `handlers`, a ref to the element, SSR and `'use client'` support.
- **Vue 3:** `import { MatFrame, MatFramePlugin } from 'matframe/vue'`, with props, events and a template ref API.
- **Angular:** documented setup and a complete standalone component example.
- **PHP:** `composer require bossartemii/matframe`, `MatFrame::script()`, `MatFrame::tag()`, `MatFrame::inline()`, `MatFrame::child()` with full escaping.
- `package.json` `exports` map with types for every entry point.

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
