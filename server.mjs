/*! MatFrame server rendering — https://github.com/bossartemii/matframe — MIT
 *
 * Renders <mat-frame> as static HTML with a declarative shadow root, so the skeleton is visible
 * (and the space reserved) before any JavaScript runs. In the browser the element adopts that
 * shadow root and takes over. Works in Node, Deno, Bun, edge runtimes, any template engine.
 *
 *   import { renderMatFrame } from 'matframe/server';
 *   html += renderMatFrame({ src: 'https://widget.example.com', autoHeight: true, lazy: true, height: 240 });
 */
import core from './matframe.js';

const FLAGS = new Set(['auto-height', 'lazy', 'handshake', 'debug']);

const escapeAttr = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/**
 * @param {Record<string, string|number|boolean|string[]|null|undefined>} attrs
 *   Attribute names in kebab-case or camelCase. true = bare attribute, false/null/undefined = left out,
 *   arrays are joined with spaces. `height` (px) reserves the initial height.
 * @returns {string}
 */
export function renderMatFrame(attrs = {}) {
  let out = '';
  let style = '';
  for (const [key, value] of Object.entries(attrs)) {
    const name = kebab(key);
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new TypeError('Invalid attribute name: ' + key);
    if (value === false || value === null || value === undefined) continue;
    if (name === 'height') { style = 'height:' + Math.max(0, Math.round(+value) || 0) + 'px'; continue; }
    if (value === true || (FLAGS.has(name) && (value === '' || value === 1 || value === '1'))) { out += ' ' + name; continue; }
    out += ' ' + name + '="' + escapeAttr(Array.isArray(value) ? value.join(' ') : value) + '"';
  }
  if (style) out += ' style="' + style + '"';
  return '<mat-frame' + out + ' state="loading"><template shadowrootmode="open">' + core.shadowHTML() + '</template></mat-frame>';
}

/** The shadow root markup (styles + skeleton + fallback), for templating systems that build the tag themselves. */
export const shadowHTML = () => core.shadowHTML();

export default renderMatFrame;
