// Bundles the React fixture app before the e2e tests run.
import { build } from 'esbuild';

export default async function () {
  await build({
    entryPoints: ['tests/fixtures/react-app.jsx'],
    bundle: true,
    outfile: 'tests/.out/react-app.js',
    format: 'iife',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"development"' },
    logLevel: 'error'
  });
}
