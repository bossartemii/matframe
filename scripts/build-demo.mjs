// Builds docs/index.html (the GitHub Pages demo) by inlining matframe.js into demo/template.html
import { readFileSync, writeFileSync } from 'node:fs';
const tpl = readFileSync(new URL('../demo/template.html', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../matframe.js', import.meta.url), 'utf8');
const devtools = readFileSync(new URL('../devtools.js', import.meta.url), 'utf8');
// Inline scripts must not contain "</script", or the browser ends the <script> tag there.
const inline = (code) => code.replace(/<\/script/gi, '<\\/script');
writeFileSync(new URL('../docs/index.html', import.meta.url), tpl.replace('/*LIB*/', () => inline(lib)).replace('/*DEVTOOLS*/', () => inline(devtools)));
console.log('docs/index.html built');
