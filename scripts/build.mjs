// Builds matframe.min.js from matframe.js and regenerates the demo.
// Usage: npm run build
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { transform } from 'esbuild';

const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('matframe.js', root), 'utf8');

const { code } = await transform(src, {
  minify: true,
  target: 'es2019',
  legalComments: 'inline', // keeps the /*! MatFrame ... MIT */ banner
  // Internal members start with one underscore. The wire key __mf is reserved so min and non-min builds interoperate.
  mangleProps: /^_[^_]/,
  reserveProps: /^__/
});
writeFileSync(new URL('matframe.min.js', root), code);

const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log('matframe.js      ', kb(src.length), '·', kb(gzipSync(src).length), 'gzip');
console.log('matframe.min.js  ', kb(code.length), '·', kb(gzipSync(code).length), 'gzip');

await import('./build-demo.mjs');
