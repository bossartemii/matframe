/*! MatFrame v0.1.0 — a better <iframe>. Web component, zero dependencies. MIT License. https://github.com/bossartemii/matframe */
(function (global) {
  'use strict';

  var SANDBOX = {
    strict: 'allow-scripts',
    standard: 'allow-scripts allow-forms allow-popups allow-modals',
    trusted: 'allow-scripts allow-forms allow-popups allow-modals allow-same-origin allow-downloads'
  };
  var seq = 0;

  /* UI and error strings. Override any of them: MatFrame.strings.retry = 'Riprova' */
  var T = {
    retry: 'Retry',
    open: 'Open in new tab ↗',
    noReply: 'The content did not respond in time. It may be blocked or not compatible.',
    slow: 'Loading is taking too long.',
    removed: 'MatFrame was removed from the page',
    reloaded: 'Content was reloaded',
    timeout: 'Timed out calling',
    notExposedParent: 'Method not exposed by the parent:',
    notExposedChild: 'Method not exposed by the child:',
    title: 'Embedded content'
  };

  var CSS = [
    ':host{display:block;position:relative;height:300px;border-radius:var(--mf-radius,14px);overflow:hidden;',
    'background:var(--mf-bg,#ececef);transition:height .25s ease}',
    '.wrap{position:absolute;inset:0}',
    'iframe{border:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .3s}',
    ':host([state=ready]) iframe{opacity:1}',
    '.skel{position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent) var(--mf-bg,#ececef);',
    'background-size:200% 100%;animation:sh 1.2s linear infinite}',
    ':host([state=ready]) .skel,:host([state=error]) .skel{display:none}',
    '@keyframes sh{from{background-position:150% 0}to{background-position:-50% 0}}',
    '.err{display:none;position:absolute;inset:0;flex-direction:column;align-items:center;justify-content:center;gap:10px;',
    'padding:16px;text-align:center;font:15px/1.4 system-ui,sans-serif;color:var(--mf-ink,#222)}',
    ':host([state=error]) .err{display:flex}',
    '.err p{margin:0;max-width:34ch}.row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}',
    '.err a,.err button{font:inherit;font-size:14px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid currentColor;',
    'background:transparent;color:inherit;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer}',
    '@media (prefers-reduced-motion:reduce){.skel{animation:none}:host,iframe{transition:none}}'
  ].join('');

  /* ---------------- Parent side: <mat-frame> ---------------- */
  var Base = global.HTMLElement || function () {};

  class MatFrameElement extends Base {
    static get observedAttributes() { return ['src', 'srcdoc', 'theme']; }

    constructor() {
      super();
      this._root = this.attachShadow({ mode: 'open' });
      this._root.innerHTML = '<style>' + CSS + '</style><div class="wrap"><div class="skel" part="skeleton"></div>' +
        '<div class="err" part="error"><p class="msg"></p><div class="row"><button class="retry" type="button"></button>' +
        '<a class="open" target="_blank" rel="noopener"></a></div></div></div>';
      this._wrap = this._root.querySelector('.wrap');
      this._root.querySelector('.retry').addEventListener('click', () => this.reload());
      this._frame = null;
      this._pending = new Map();
      this._handlers = {};
      this._queue = [];
      this._ready = false;
      this._onMsg = this._onMsg.bind(this);
    }

    connectedCallback() {
      this.setAttribute('state', this._st || 'idle');
      window.addEventListener('message', this._onMsg);
      if (this._started) return;
      if (this.hasAttribute('lazy') && 'IntersectionObserver' in window) {
        this._io = new IntersectionObserver((es) => {
          if (es.some((e) => e.isIntersecting)) { this._io.disconnect(); this._start(); }
        }, { rootMargin: this.getAttribute('lazy-margin') || '200px' });
        this._io.observe(this);
      } else this._start();
    }

    disconnectedCallback() {
      window.removeEventListener('message', this._onMsg);
      if (this._io) this._io.disconnect();
      if (this._ro) this._ro.disconnect();
      clearTimeout(this._timer);
      this._rejectAll(T.removed);
    }

    attributeChangedCallback(name, oldV, newV) {
      if (!this._started || oldV === newV) return;
      if (name === 'theme') this._post({ t: 'theme', theme: newV });
      else this._start();
    }

    /* Public API */
    get state() { return this._st || 'idle'; }
    get ready() { return this._ready; }
    get contentWindow() { return this._frame ? this._frame.contentWindow : null; }

    /** Call a function exposed by the child. Returns a Promise. */
    call(method) {
      var args = Array.prototype.slice.call(arguments, 1);
      var ms = +this.getAttribute('call-timeout') || 5000;
      return new Promise((resolve, reject) => {
        var id = ++seq;
        var timer = setTimeout(() => { this._pending.delete(id); reject(new Error(T.timeout + ' "' + method + '"')); }, ms);
        this._pending.set(id, { resolve: resolve, reject: reject, timer: timer });
        this._send({ t: 'call', id: id, method: method, args: args });
      });
    }
    /** Expose functions the child can call with MatFrame.child.call(). */
    expose(handlers) { Object.assign(this._handlers, handlers); return this; }
    /** Send an event to the child (MatFrame.child.on(name, fn)). */
    emit(name, data) { this._send({ t: 'event', name: name, data: data }); }
    reload() { this._start(); }

    /* Internals */
    _start() {
      this._started = true;
      if (!this.hasAttribute('src') && !this.hasAttribute('srcdoc')) return; // stay idle until there is content
      this._ready = false;
      this._queue = [];
      this._rejectAll(T.reloaded);
      this._root.querySelector('.retry').textContent = T.retry;
      this._root.querySelector('.open').textContent = T.open;
      if (this._ro) this._ro.disconnect();
      this._state('loading');

      var src = this.getAttribute('src');
      var doc = this.getAttribute('srcdoc');
      var a = this._root.querySelector('.open');
      a.href = src || '#';
      a.style.display = src ? '' : 'none';

      var old = this._frame;
      var f = document.createElement('iframe');
      var sb = this.getAttribute('sandbox') || 'standard';
      if (sb !== 'none') f.setAttribute('sandbox', SANDBOX[sb] != null ? SANDBOX[sb] : sb);
      f.title = this.getAttribute('title') || T.title;
      if (this.hasAttribute('allow')) f.setAttribute('allow', this.getAttribute('allow'));
      f.referrerPolicy = this.getAttribute('referrerpolicy') || 'strict-origin-when-cross-origin';
      f.setAttribute('part', 'frame');
      f.addEventListener('load', () => this._loaded(f));
      if (doc != null) f.srcdoc = doc; else if (src) f.src = src;
      this._frame = f;
      if (old) old.remove();
      this._wrap.insertBefore(f, this._wrap.firstChild);

      clearTimeout(this._timer);
      var ms = +this.getAttribute('timeout') || 10000;
      this._timer = setTimeout(() => this._fail(this.hasAttribute('handshake') ? T.noReply : T.slow), ms);
    }

    _loaded(f) {
      if (f !== this._frame) return;
      if (!this.hasAttribute('handshake')) { clearTimeout(this._timer); if (this._st !== 'ready') this._state('ready'); }
      this._watchSameOrigin();
      this._fire('mf-load');
    }

    _watchSameOrigin() {
      if (!this.hasAttribute('auto-height')) return;
      var d = null;
      try { d = this._frame.contentDocument; } catch (e) {}
      if (!d || !d.documentElement) return; // cross-origin: the child reports its height
      var el = d.documentElement;
      this._ro = new ResizeObserver(() => this._setHeight(el.getBoundingClientRect().height));
      this._ro.observe(el);
    }

    _onMsg(e) {
      if (!this._frame || e.source !== this._frame.contentWindow) return;
      var m = e.data;
      if (!m || m.__mf !== 1) return;
      var allowed = this.getAttribute('origin');
      if (allowed && allowed !== '*' && e.origin !== allowed) return;

      switch (m.t) {
        case 'hello':
          this._ready = true;
          clearTimeout(this._timer);
          this._state('ready');
          if (this.hasAttribute('theme')) this._post({ t: 'theme', theme: this.getAttribute('theme') });
          this._queue.splice(0).forEach((x) => this._post(x));
          this._fire('mf-ready');
          break;
        case 'height':
          if (this.hasAttribute('auto-height')) this._setHeight(m.h);
          break;
        case 'result': {
          var p = this._pending.get(m.id);
          if (!p) return;
          this._pending.delete(m.id);
          clearTimeout(p.timer);
          if (m.error) p.reject(new Error(m.error)); else p.resolve(m.value);
          break;
        }
        case 'call': this._handleCall(m); break;
        case 'event': this._fire('mf-message', { name: m.name, data: m.data }); break;
      }
    }

    async _handleCall(m) {
      var r;
      try {
        var fn = this._handlers[m.method];
        if (typeof fn !== 'function') throw new Error(T.notExposedParent + ' ' + m.method);
        r = { value: await fn.apply(this, m.args || []) };
      } catch (err) { r = { error: String((err && err.message) || err) }; }
      this._post(Object.assign({ t: 'result', id: m.id }, r));
    }

    _send(m) { if (this._ready) this._post(m); else this._queue.push(m); }
    _post(m) {
      var w = this.contentWindow;
      if (w) w.postMessage(Object.assign({ __mf: 1 }, m), this.getAttribute('origin') || '*');
    }

    _setHeight(h) {
      h = Math.ceil(+h || 0);
      var min = +this.getAttribute('min-height') || 0;
      var max = +this.getAttribute('max-height') || Infinity;
      h = Math.max(min, Math.min(max, h));
      if (h === this._h) return;
      this._h = h;
      this.style.height = h + 'px';
      this._fire('mf-resize', { height: h });
    }

    _state(s) { this._st = s; this.setAttribute('state', s); this._fire('mf-state', { state: s }); }

    _fail(msg) {
      this._root.querySelector('.msg').textContent = msg;
      this._state('error');
      this._fire('mf-error', { message: msg });
    }

    _rejectAll(why) {
      this._pending.forEach((p) => { clearTimeout(p.timer); p.reject(new Error(why)); });
      this._pending.clear();
    }

    _fire(name, detail) {
      this.dispatchEvent(new CustomEvent(name, { detail: detail || {}, bubbles: true, composed: true }));
    }
  }

  /* ---------------- Child side: MatFrame.child ---------------- */
  var child = {
    _h: {}, _ev: {}, _p: new Map(), _seq: 0, _origin: '*', _themeFns: [], _on: false,

    /** Call this inside the embedded page. */
    init: function (opts) {
      opts = opts || {};
      if (child._on || global.parent === global) return child;
      child._on = true;
      child._origin = opts.parentOrigin || '*';

      global.addEventListener('message', function (e) {
        if (e.source !== global.parent) return;
        var m = e.data;
        if (!m || m.__mf !== 1) return;
        if (child._origin !== '*' && e.origin !== child._origin) return;
        if (m.t === 'theme') {
          if (m.theme) document.documentElement.dataset.theme = m.theme;
          child._themeFns.forEach(function (fn) { fn(m.theme); });
        } else if (m.t === 'call') {
          Promise.resolve().then(function () {
            var fn = child._h[m.method];
            if (typeof fn !== 'function') throw new Error(T.notExposedChild + ' ' + m.method);
            return fn.apply(null, m.args || []);
          }).then(function (v) { child._post({ t: 'result', id: m.id, value: v }); },
                  function (err) { child._post({ t: 'result', id: m.id, error: String((err && err.message) || err) }); });
        } else if (m.t === 'result') {
          var p = child._p.get(m.id);
          if (!p) return;
          child._p.delete(m.id);
          if (m.error) p.reject(new Error(m.error)); else p.resolve(m.value);
        } else if (m.t === 'event') {
          (child._ev[m.name] || []).forEach(function (fn) { fn(m.data); });
        }
      });

      var go = function () {
        var report = function () {
          child._post({ t: 'height', h: document.documentElement.getBoundingClientRect().height });
        };
        if ('ResizeObserver' in global) {
          var ro = new ResizeObserver(report);
          ro.observe(document.documentElement);
          if (document.body) ro.observe(document.body);
        }
        global.addEventListener('load', report);
        report();
        child._post({ t: 'hello' });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
      return child;
    },
    expose: function (h) { Object.assign(child._h, h); return child; },
    call: function (method) {
      var args = Array.prototype.slice.call(arguments, 1);
      return new Promise(function (resolve, reject) {
        var id = ++child._seq;
        child._p.set(id, { resolve: resolve, reject: reject });
        child._post({ t: 'call', id: id, method: method, args: args });
      });
    },
    emit: function (name, data) { child._post({ t: 'event', name: name, data: data }); },
    on: function (name, fn) { (child._ev[name] = child._ev[name] || []).push(fn); return child; },
    onTheme: function (fn) { child._themeFns.push(fn); return child; },
    _post: function (m) { global.parent.postMessage(Object.assign({ __mf: 1 }, m), child._origin); }
  };

  if (global.customElements && !global.customElements.get('mat-frame')) {
    global.customElements.define('mat-frame', MatFrameElement);
  }
  global.MatFrame = { version: '0.1.0', Element: MatFrameElement, child: child, sandbox: SANDBOX, strings: T };
  if (typeof module === 'object' && module.exports) module.exports = global.MatFrame;
})(typeof window !== 'undefined' ? window : this);
