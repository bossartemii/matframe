# MatFrame wire protocol

Parent (`<mat-frame>`) and child (`MatFrame.child`) talk with `window.postMessage`. This document is the contract between the two halves, so they can be upgraded independently.

**Protocol version: 1.** Every message carries `v: 1`. A peer that receives another version ignores the message and warns once in the console. A parent that receives a `hello` with another version shows the fallback with reason `protocol`. Messages without `v` (MatFrame ≤ 0.1.3) are treated as version 1.

## Envelope

```js
{ __mf: 1, v: 1, t: '<type>', ...fields }
```

`__mf` marks MatFrame traffic; anything else on the channel is ignored.

## Who accepts what

- **Parent:** only messages whose `event.source` is its own iframe's `contentWindow`, and whose `event.origin` is in `origin` (exact string match; empty or `*` = any).
- **Child:** only messages whose `event.source` is `window.parent`, and whose `event.origin` is in `parentOrigins` (exact match; empty or `*` = any).
- **Target origin of outgoing messages:** the peer's origin once known (learned from its first accepted message), otherwise the single configured origin, otherwise `*`. A child in an opaque (`"null"`) origin can only be reached with `*`: browsers allow nothing else.

## Messages

| `t` | From | Fields | Meaning |
|---|---|---|---|
| `hello` | child | `lib` (version string), `deferred` (optional `true`) | Child is connected. Parent flushes its queue. Without `deferred`, the frame becomes ready (`mf-ready`); with it, the parent fires `mf-connect` and waits for `ready`. |
| `ready` | child | — | Sent by `MatFrame.child.ready()` after a deferred hello. Parent fires `mf-ready`. Older parents ignore it (they treat the hello as ready). |
| `height` | child | `h` (CSS px, integer) | Document height. Sent at most once per animation frame, only when it changes. |
| `theme` | parent | `theme` | Sets `data-theme` on the child's `<html>` and calls `onTheme` callbacks. |
| `call` | both | `id`, `method`, `args` (array) | Call an exposed function. `id` is unique per sender. |
| `result` | both | `id`, `value` **or** `error` | Answer to `call`. Not sent if the call was cancelled. |
| `cancel` | both | `id` | The caller aborted or timed out. The callee's `this.signal` aborts. |
| `event` | both | `name`, `data` | Fire-and-forget event (`emit`). |

## Errors

Errors don't survive structured clone, so `error` is a plain object:

```js
{ name: 'ValidationError', message: 'Email is invalid', code: 'E_BAD', data: { field: 'email' } }
```

`code` is kept if it is a string or number; `data` if it can be cloned. The receiver rebuilds an `Error` with the same `name`, `message`, `code`, `data` and `remote: true`. A plain string (older peers) is accepted as the message.

## Values

Arguments, results and event data go through the [structured clone algorithm](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm): plain objects, arrays, primitives, `Date`, `Map`, `Set`, `Blob`, typed arrays are fine; **functions, DOM nodes, class instances (their prototype is lost) and symbols are not**. A call with arguments that can't be cloned rejects immediately with `DataCloneError`; a result that can't be cloned comes back as a `DataCloneError`.

## Timeouts and lifecycle

- Parent calls: `call-timeout` attribute, default 5000 ms. Child calls: default 10000 ms. Per call: `request(method, args, { timeout })`, `0` = none.
- Reloading or removing the frame rejects every pending call on the parent and aborts every running handler.
