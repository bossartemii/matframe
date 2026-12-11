/*! MatFrame for Vue 3 — https://github.com/bossartemii/matframe — MIT */
import { defineComponent, h, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import '../matframe.js';

const ATTRS = {
  src: 'src', srcdoc: 'srcdoc', minHeight: 'min-height', maxHeight: 'max-height',
  lazyMargin: 'lazy-margin', timeout: 'timeout', handshakeGrace: 'handshake-grace', readyTimeout: 'ready-timeout',
  sandbox: 'sandbox', origin: 'origin', theme: 'theme', callTimeout: 'call-timeout',
  title: 'title', allow: 'allow', referrerpolicy: 'referrerpolicy'
};
const FLAGS = { autoHeight: 'auto-height', lazy: 'lazy', handshake: 'handshake', debug: 'debug' };
const EVENTS = { 'mf-state': 'state', 'mf-load': 'load', 'mf-ready': 'ready', 'mf-resize': 'resize', 'mf-message': 'message', 'mf-error': 'error', 'mf-connect': 'connect', 'mf-resize-loop': 'resize-loop', 'mf-trace': 'trace' };

const props = {};
for (const k in ATTRS) props[k] = { type: [String, Number], default: undefined };
for (const k in FLAGS) props[k] = { type: Boolean, default: false };
props.handlers = { type: Object, default: undefined };
props.handlerOrigins = { type: Array, default: undefined };

export const MatFrame = defineComponent({
  name: 'MatFrame',
  inheritAttrs: true,
  props,
  emits: Object.values(EVENTS),
  setup(p, { emit, expose }) {
    const el = ref(null);
    const listeners = Object.keys(EVENTS).map((ev) => [ev, (e) => emit(EVENTS[ev], e.detail, e)]);
    const register = () => {
      if (p.handlers && el.value && typeof el.value.expose === 'function') {
        el.value.expose(p.handlers, p.handlerOrigins ? { origins: p.handlerOrigins } : undefined);
      }
    };

    onMounted(() => {
      listeners.forEach(([ev, fn]) => el.value.addEventListener(ev, fn));
      // The element starts as soon as it is in the DOM: report the state it is already in.
      const state = el.value.state;
      emit('state', { state }, new CustomEvent('mf-state', { detail: { state } }));
      if (el.value.ready) emit('ready', {}, new CustomEvent('mf-ready', { detail: {} }));
      register();
    });
    onBeforeUnmount(() => {
      if (el.value) listeners.forEach(([ev, fn]) => el.value.removeEventListener(ev, fn));
    });
    watch(() => [p.handlers, p.handlerOrigins], register);

    // Template ref API: frameRef.value.call('getInfo')
    expose({
      call: (...a) => el.value.call(...a),
      request: (...a) => el.value.request(...a),
      emit: (...a) => el.value.emit(...a),
      reload: () => el.value.reload(),
      get element() { return el.value; }
    });

    return () => {
      const attrs = { ref: el };
      for (const k in ATTRS) if (p[k] != null) attrs[ATTRS[k]] = String(p[k]);
      // Vue 3 writes false as "false", which still counts as set: add flags only when true.
      for (const k in FLAGS) if (p[k]) attrs[FLAGS[k]] = '';
      return h('mat-frame', attrs);
    };
  }
});

/** app.use(MatFramePlugin) registers <MatFrame> globally. */
export const MatFramePlugin = { install(app) { app.component('MatFrame', MatFrame); } };
export default MatFrame;
