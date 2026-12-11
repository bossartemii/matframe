// The public surface is declared once in scripts/schema.mjs. These tests fail if the core,
// a wrapper or the PHP helper forgets an attribute or event, so they can't drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { element } from '../../scripts/schema.mjs';

const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const core = read('matframe.js');
const react = read('react/index.mjs');
const vue = read('vue/index.mjs');
const php = read('php/src/MatFrame.php');
const server = read('server.mjs');
const dts = read('matframe.d.ts');
const manifest = JSON.parse(read('custom-elements.json'));

const passThrough = new Set(['title', 'allow', 'referrerpolicy']); // read once when the iframe is created

test('the core reads every attribute', () => {
  for (const a of element.attributes) assert.ok(core.includes(`'${a.name}'`), `matframe.js never reads "${a.name}"`);
});

test('React and Vue wrappers map every attribute and event', () => {
  for (const a of element.attributes) {
    assert.ok(react.includes(`'${a.name}'`), `react wrapper is missing attribute "${a.name}"`);
    assert.ok(vue.includes(`'${a.name}'`), `vue wrapper is missing attribute "${a.name}"`);
  }
  for (const e of element.events) {
    assert.ok(react.includes(`'${e.name}'`), `react wrapper is missing event "${e.name}"`);
    assert.ok(vue.includes(`'${e.name}'`), `vue wrapper is missing event "${e.name}"`);
    assert.ok(dts.includes(`'${e.name}'`) || passThrough.has(e.name), `matframe.d.ts is missing event "${e.name}"`);
  }
});

test('boolean attributes are flags in PHP and in the server renderer', () => {
  for (const a of element.attributes.filter((x) => x.type === 'boolean')) {
    assert.ok(php.includes(`'${a.name}'`), `PHP FLAGS is missing "${a.name}"`);
    assert.ok(server.includes(`'${a.name}'`), `server.mjs FLAGS is missing "${a.name}"`);
  }
});

test('custom-elements.json is up to date with the schema', () => {
  const decl = manifest.modules[0].declarations[0];
  assert.deepEqual(decl.attributes.map((a) => a.name), element.attributes.map((a) => a.name));
  assert.deepEqual(decl.events.map((e) => e.name), element.events.map((e) => e.name));
  assert.equal(manifest.package.version, JSON.parse(read('package.json')).version);
});

test('the PHP skeleton is byte-identical to the element', async (t) => {
  let phpHtml;
  try {
    phpHtml = execFileSync('php', ['-r', 'require "php/src/Shadow.php"; echo MatFrame\\Shadow::HTML;'], { cwd: new URL('../../', import.meta.url) }).toString();
  } catch {
    t.skip('php is not installed');
    return;
  }
  const { shadowHTML } = await import('../../server.mjs');
  assert.equal(phpHtml, shadowHTML());
});
