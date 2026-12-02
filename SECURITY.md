# Security policy

MatFrame sits on a trust boundary between pages, so security reports are welcome and taken seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private reporting instead:
**Security → Report a vulnerability** on this repository.

Include the browser, a minimal page that reproduces the problem and what an attacker can achieve. You'll get an answer within a few days, and credit in the changelog if you want it.

## Supported versions

Fixes go into the latest 0.x release.

## How MatFrame handles trust

- Messages are accepted only from the frame's own `contentWindow`, and only from origins in `origin` (parent) or `parentOrigins` (child). Without them, any origin is accepted: **set them in production**.
- Methods exposed with `{ origins: [...] }` reject callers from other origins before the handler runs.
- Outgoing messages go to the configured or learned origin. They use `*` only while no origin is known, or when the child runs in an opaque (`"null"`) origin because of the sandbox, where browsers allow nothing else.
- The default sandbox (`standard`) does not include `allow-same-origin`. `trusted` adds it: safe for content from another origin, never combine it with `allow-scripts` for same-origin content you don't trust.
- The PHP helper escapes every attribute value and JSON-encodes origins so they cannot break out of a `<script>` tag.

MatFrame does not bypass `X-Frame-Options` or CSP `frame-ancestors`, and never will.
