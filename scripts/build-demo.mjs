// Builds docs/index.html (the GitHub Pages demo) by inlining matframe.js into demo/template.html
import { readFileSync, writeFileSync } from 'node:fs';
const tpl = readFileSync(new URL('../demo/template.html', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../matframe.js', import.meta.url), 'utf8');
writeFileSync(new URL('../docs/index.html', import.meta.url), tpl.replace('/*LIB*/', () => lib));
console.log('docs/index.html built');
