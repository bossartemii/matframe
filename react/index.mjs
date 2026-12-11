'use client';
/*! MatFrame for React — https://github.com/bossartemii/matframe — MIT */
import * as React from 'react';
import '../matframe.js';

// React prop -> mat-frame attribute
const ATTRS = {
  src: 'src', srcDoc: 'srcdoc', minHeight: 'min-height', maxHeight: 'max-height',
  lazyMargin: 'lazy-margin', timeout: 'timeout', handshakeGrace: 'handshake-grace', readyTimeout: 'ready-timeout',
  sandbox: 'sandbox', origin: 'origin', theme: 'theme', callTimeout: 'call-timeout',
  title: 'title', allow: 'allow', referrerPolicy: 'referrerpolicy', id: 'id'
};
const FLAGS = { autoHeight: 'auto-height', lazy: 'lazy', handshake: 'handshake', debug: 'debug' };
// React prop -> mat-frame event
const EVENTS = {
  onStateChange: 'mf-state', onLoad: 'mf-load', onReady: 'mf-ready',
  onResize: 'mf-resize', onMessage: 'mf-message', onError: 'mf-error',
  onConnect: 'mf-connect', onResizeLoop: 'mf-resize-loop', onTrace: 'mf-trace'
};

export const MatFrame = React.forwardRef(function MatFrame(props, ref) {
  const el = React.useRef(null);
  const latest = React.useRef(props);
  latest.current = props;

  React.useImperativeHandle(ref, () => el.current, []);

  // Events: one listener per event for the element's lifetime, always calling the latest handler.
  React.useEffect(() => {
    const node = el.current;
    if (!node) return undefined;
    const offs = Object.keys(EVENTS).map((prop) => {
      const fn = (e) => { const h = latest.current[prop]; if (h) h(e.detail, e); };
      node.addEventListener(EVENTS[prop], fn);
      return () => node.removeEventListener(EVENTS[prop], fn);
    });
    // The element starts loading as soon as it is in the DOM, before effects run:
    // report the state it is already in, so onStateChange never misses 'loading'.
    const now = latest.current;
    if (now.onStateChange) now.onStateChange({ state: node.state }, new CustomEvent('mf-state', { detail: { state: node.state } }));
    if (node.ready && now.onReady) now.onReady({}, new CustomEvent('mf-ready', { detail: {} }));
    return () => offs.forEach((off) => off());
  }, []);

  // Functions the child can call.
  const { handlers, handlerOrigins } = props;
  React.useEffect(() => {
    const node = el.current;
    if (handlers && node && typeof node.expose === 'function') {
      node.expose(handlers, handlerOrigins ? { origins: handlerOrigins } : undefined);
    }
  }, [handlers, handlerOrigins]);

  const attrs = { ref: el, className: props.className, style: props.style };
  for (const k in ATTRS) if (props[k] != null) attrs[ATTRS[k]] = String(props[k]);
  // Only present when true: React 18 would otherwise write "false", which still counts as set.
  for (const k in FLAGS) if (props[k]) attrs[FLAGS[k]] = '';
  return React.createElement('mat-frame', attrs);
});

/** Hook alternative: const ref = useMatFrame(); <MatFrame ref={ref} /> ; ref.current.call(...) */
export function useMatFrame() { return React.useRef(null); }

export default MatFrame;
