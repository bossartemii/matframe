// Single source of truth for the <mat-frame> public surface.
// scripts/build.mjs turns it into custom-elements.json and vscode.html-custom-data.json,
// and tests/unit/schema.test.mjs checks that the core and every wrapper implement all of it.

export const element = {
  tag: 'mat-frame',
  className: 'MatFrameElement',
  description: 'An <iframe> wrapper for embeds you control: auto-height, cancellable Promise RPC, origin allowlists, lazy loading, fallback and theme sync.',
  attributes: [
    { name: 'src', type: 'string', description: 'URL to load, as on <iframe>. Changing it reloads.' },
    { name: 'srcdoc', type: 'string', description: 'Inline HTML to load instead of src.' },
    { name: 'auto-height', type: 'boolean', description: 'Resize to the content height (grows and shrinks).' },
    { name: 'min-height', type: 'number', description: 'Lower limit for auto-height, in px.' },
    { name: 'max-height', type: 'number', description: 'Upper limit for auto-height, in px.' },
    { name: 'lazy', type: 'boolean', description: 'Start loading when the frame is near the viewport.' },
    { name: 'lazy-margin', type: 'string', default: '200px', description: 'How early lazy loading starts.' },
    { name: 'handshake', type: 'boolean', description: 'Wait for the child to call MatFrame.child.init(); show the fallback if it never does.' },
    { name: 'timeout', type: 'number', default: '10000', description: 'Milliseconds to wait for the document to load (fallback reason "timeout").' },
    { name: 'handshake-grace', type: 'number', default: '2000', description: 'With handshake: milliseconds after load to wait for the child (fallback reason "no-handshake").' },
    { name: 'ready-timeout', type: 'number', default: '15000', description: 'With init({ deferReady: true }): milliseconds to wait for MatFrame.child.ready().' },
    { name: 'sandbox', type: "'strict' | 'standard' | 'trusted' | 'none' | string", default: 'standard', description: 'Sandbox preset or raw sandbox flags.', values: ['strict', 'standard', 'trusted', 'none'] },
    { name: 'origin', type: 'string', description: 'Allowed child origins, space-separated. Set it in production (with sandbox="trusted").' },
    { name: 'theme', type: 'string', description: 'Sent to the child as data-theme on its <html>.' },
    { name: 'call-timeout', type: 'number', default: '5000', description: 'Default milliseconds before call() / request() rejects.' },
    { name: 'title', type: 'string', description: 'Accessible title of the inner iframe.' },
    { name: 'allow', type: 'string', description: 'Permissions policy of the inner iframe.' },
    { name: 'referrerpolicy', type: 'string', default: 'strict-origin-when-cross-origin', description: 'Referrer policy of the inner iframe.' },
    { name: 'debug', type: 'boolean', description: 'Report every protocol message as an mf-trace event (shown by matframe/devtools).' }
  ],
  events: [
    { name: 'mf-state', detail: '{ state }', description: 'State changed: idle, loading, ready or error.' },
    { name: 'mf-load', detail: '{}', description: 'The inner document fired load.' },
    { name: 'mf-connect', detail: '{}', description: 'The child said hello but deferred being ready; calls already work.' },
    { name: 'mf-ready', detail: '{}', description: 'The child is connected and ready.' },
    { name: 'mf-resize', detail: '{ height }', description: 'Auto-height changed the frame height.' },
    { name: 'mf-message', detail: '{ name, data }', description: 'Event sent by the child with emit().' },
    { name: 'mf-error', detail: '{ message, reason }', description: 'Fallback shown. reason: timeout, no-handshake or protocol.' },
    { name: 'mf-resize-loop', detail: '{ height }', description: 'Auto-height stopped because the child grows with the frame.' },
    { name: 'mf-trace', detail: '{ dir, type, message, origin, reason, time }', description: 'With debug: a protocol message was sent, received, queued or dropped.' }
  ],
  methods: [
    { name: 'call', signature: '(method: string, ...args: unknown[]) => Promise<unknown>', description: 'Call a function exposed by the child.' },
    { name: 'request', signature: '(method: string, args?: unknown[], opts?: { signal?: AbortSignal; timeout?: number }) => Promise<unknown>', description: 'Like call(), cancellable and with its own timeout.' },
    { name: 'expose', signature: '(handlers: Record<string, Function>, opts?: { origins?: string[] }) => this', description: 'Functions the child can call; optionally only from some origins.' },
    { name: 'emit', signature: '(name: string, data?: unknown) => void', description: 'Send an event to the child.' },
    { name: 'reload', signature: '() => void', description: 'Reload the content.' }
  ],
  properties: [
    { name: 'state', type: "'idle' | 'loading' | 'ready' | 'error'", readonly: true, description: 'Current state, also reflected as the state attribute.' },
    { name: 'ready', type: 'boolean', readonly: true, description: 'Connected and ready.' },
    { name: 'connected', type: 'boolean', readonly: true, description: 'The child said hello; calls work.' },
    { name: 'errorReason', type: "'timeout' | 'no-handshake' | 'protocol' | null", readonly: true, description: 'Why the fallback is shown.' },
    { name: 'contentWindow', type: 'Window | null', readonly: true, description: 'The inner iframe window.' }
  ],
  cssParts: [
    { name: 'frame', description: 'The inner iframe.' },
    { name: 'skeleton', description: 'The loading placeholder.' },
    { name: 'error', description: 'The fallback panel.' }
  ],
  cssProperties: [
    { name: '--mf-bg', default: '#ececef', description: 'Background of the frame and skeleton.' },
    { name: '--mf-ink', default: '#222', description: 'Text colour of the fallback.' },
    { name: '--mf-radius', default: '14px', description: 'Corner radius.' }
  ]
};

export function customElementsManifest(version) {
  const e = element;
  return {
    schemaVersion: '1.0.0',
    readme: 'README.md',
    modules: [{
      kind: 'javascript-module',
      path: 'matframe.js',
      declarations: [{
        kind: 'class',
        name: e.className,
        tagName: e.tag,
        customElement: true,
        description: e.description,
        superclass: { name: 'HTMLElement' },
        attributes: e.attributes.map((a) => ({ name: a.name, type: { text: a.type }, ...(a.default ? { default: a.default } : {}), description: a.description })),
        events: e.events.map((ev) => ({ name: ev.name, type: { text: `CustomEvent<${ev.detail}>` }, description: ev.description })),
        members: [
          ...e.methods.map((m) => ({ kind: 'method', name: m.name, description: m.description, type: { text: m.signature } })),
          ...e.properties.map((p) => ({ kind: 'field', name: p.name, readonly: p.readonly, type: { text: p.type }, description: p.description }))
        ],
        cssParts: e.cssParts,
        cssProperties: e.cssProperties
      }],
      exports: [{ kind: 'custom-element-definition', name: e.tag, declaration: { name: e.className, module: 'matframe.js' } }]
    }],
    package: { name: 'matframe', version }
  };
}

export function vscodeHtmlData() {
  const e = element;
  return {
    version: 1.1,
    tags: [{
      name: e.tag,
      description: e.description,
      attributes: e.attributes.map((a) => ({
        name: a.name,
        description: a.description + (a.default ? ` Default: ${a.default}.` : ''),
        ...(a.type === 'boolean' ? { valueSet: 'v' } : {}),
        ...(a.values ? { values: a.values.map((name) => ({ name })) } : {})
      })),
      references: [{ name: 'Documentation', url: 'https://github.com/bossartemii/matframe#readme' }]
    }]
  };
}
