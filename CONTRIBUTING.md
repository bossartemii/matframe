# Contributing

Thanks for helping improve MatFrame.

- **Bugs:** open an issue with the browser, a minimal HTML example and what you expected.
- **Ideas:** open an issue before a large pull request, so we can agree on the API.
- **Security:** report privately, see [SECURITY.md](SECURITY.md).

## Development

```bash
npm install
npx playwright install chromium
npm run build      # matframe.min.js + docs/index.html
npm test           # unit tests (Node) + browser tests (Playwright)
npm run test:php   # PHP helper
```

- `matframe.js` is the core: keep it dependency-free and small.
- Framework wrappers live in `react/`, `vue/` and `php/src/`: keep them thin.
- The demo is `demo/template.html`; `npm run build` regenerates `docs/index.html`.
- The browser tests use two local ports, so cross-origin behaviour is tested for real.

Contributions are released under the MIT License.
