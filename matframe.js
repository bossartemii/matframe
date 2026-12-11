/*! MatFrame v0.1.7 — an <iframe> wrapper for embeds you control. Web component, zero dependencies. MIT License. https://github.com/bossartemii/matframe */
(function (global) {
  'use strict';

  var SANDBOX = {
    strict: 'allow-scripts',
    standard: 'allow-scripts allow-forms allow-popups allow-modals',
    trusted: 'allow-scripts allow-forms allow-popups allow-modals allow-same-origin allow-downloads'
  };
  var seq = 0;
  var PROTOCOL = 1; // wire format version, see PROTOCOL.md
  var VERSION = '0.1.7';

  /* UI and error strings. Override any of them: MatFrame.strings.retry = 'Riprova' */
  var T = {
    retry: 'Retry',
    open: 'Open in new tab \u2197',
    noReply: 'The content loaded but never answered. It may block embedding or not use MatFrame.',
    slow: 'The content is taking too long to load.',
    removed: 'MatFrame was removed from the page',
    reloaded: 'Content was reloaded',
    timeout: 'Timed out calling',
    aborted: 'Aborted call to',
    originDenied: 'Origin not allowed to call',
    notExposedParent: 'Method not exposed by the parent:',
    notExposedChild: 'Method not exposed by the child:',
    title: 'Embedded content',
    protocol: 'The embedded page uses an incompatible MatFrame version.',
    notCloneable: 'Could not send a value that cannot be cloned (functions, DOM nodes, class instances):'
  };

  /* ---------------- Helpers ---------------- */
  function list(v) {
    return (Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\s,]+/)).filter(Boolean);
  }
  function allowed(origins, origin) {
    return !origins.length || origins.indexOf('*') > -1 || origins.indexOf(origin) > -1;
  }
  /* Every console message has a stable code, searchable and documented:
     https://github.com/bossartemii/matframe#console-messages */
  var DOCS = 'https://github.com/bossartemii/matframe#console-messages';
  var warned = {};
  function warn(code, text, onceKey) {
    if (onceKey) { if (warned[onceKey]) return; warned[onceKey] = 1; }
    if (global.console) console.warn('[matframe] ' + code + ': ' + text + ' (' + DOCS + ')');
  }
  function name(el) { return el.id ? '#' + el.id : '<mat-frame src="' + (el.getAttribute('src') || 'srcdoc') + '">'; }

  function target(origin) { return origin && origin !== 'null' ? origin : '*'; }

  /* Errors do not survive structured clone, so they travel as a plain envelope. */
  function toWireError(e) {
    var out = { name: 'Error', message: String(e) };
    if (e && typeof e === 'object') {
      out.name = String(e.name || 'Error');
      out.message = String(e.message != null ? e.message : e);
      if (typeof e.code === 'string' || typeof e.code === 'number') out.code = e.code;
      if (e.data !== undefined) {
        try { out.data = typeof structuredClone === 'function' ? structuredClone(e.data) : JSON.parse(JSON.stringify(e.data)); }
        catch (x) { /* not cloneable: leave it out */ }
      }
    }
    return out;
  }
  function fromWireError(w) {
    if (typeof w === 'string') return new Error(w); // older peers sent only the message
    var e = new Error(w.message);
    e.name = w.name || 'Error';
    if (w.code !== undefined) e.code = w.code;
    if (w.data !== undefined) e.data = w.data;
    e.remote = true;
    return e;
  }
  function abortError(msg) {
    try { return new DOMException(msg, 'AbortError'); }
    catch (e) { var err = new Error(msg); err.name = 'AbortError'; return err; }
  }

  /* RPC engine shared by both sides: pending calls, handlers, cancellation. */
  function Peer(send, unsend, notExposedKey) {
    this.send = send;           // send a message (may be queued until the handshake)
    this.unsend = unsend;       // remove a queued call; true if it never left
    this.notExposedKey = notExposedKey;
    this.pending = new Map();   // our calls waiting for a result
    this.incoming = new Map();  // their calls we are running: id -> AbortController
    this.handlers = {};
  }
  Peer.prototype.expose = function (h, opts) {
    var origins = opts && opts.origins != null ? list(opts.origins) : null;
    for (var k in h) if (typeof h[k] === 'function') this.handlers[k] = { fn: h[k], origins: origins };
  };
  Peer.prototype.request = function (method, args, opts, defTimeout) {
    var self = this;
    opts = opts || {};
    var signal = opts.signal;
    var ms = opts.timeout != null ? +opts.timeout : defTimeout;
    var label = '"' + method + '"';
    return new Promise(function (resolve, reject) {
      if (signal && signal.aborted) { reject(abortError(T.aborted + ' ' + label)); return; }
      var id = ++seq, timer;
      function cleanup() {
        self.pending.delete(id);
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onAbort);
      }
      function cancel(err) {
        if (!self.pending.has(id)) return;
        cleanup();
        if (!self.unsend(id)) self.send({ t: 'cancel', id: id });
        reject(err);
      }
      function onAbort() { cancel(abortError(T.aborted + ' ' + label)); }
      self.pending.set(id, {
        resolve: function (v) { cleanup(); resolve(v); },
        reject: function (e) { cleanup(); reject(e); }
      });
      if (ms > 0 && isFinite(ms)) timer = setTimeout(function () { cancel(new Error(T.timeout + ' ' + label)); }, ms);
      if (signal) signal.addEventListener('abort', onAbort);
      try { self.send({ t: 'call', id: id, method: method, args: args || [] }); }
      catch (x) { cleanup(); self.unsend(id); var err = new Error(T.notCloneable + ' arguments of ' + label); err.name = 'DataCloneError'; reject(err); }
    });
  };
  Peer.prototype.onResult = function (m) {
    var p = this.pending.get(m.id);
    if (!p) return; // already aborted or timed out
    if (m.error) p.reject(fromWireError(m.error)); else p.resolve(m.value);
  };
  Peer.prototype.onCall = function (m, origin, ctx) {
    var self = this;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    self.incoming.set(m.id, ctl);
    Promise.resolve().then(function () {
      var h = self.handlers[m.method];
      if (!h) throw new Error(T[self.notExposedKey] + ' ' + m.method);
      if (h.origins && !allowed(h.origins, origin)) throw new Error(T.originDenied + ' "' + m.method + '"');
      var context = { signal: ctl ? ctl.signal : undefined, origin: origin };
      for (var k in ctx) context[k] = ctx[k];
      return h.fn.apply(context, m.args || []);
    }).then(function (v) { return { value: v }; },
            function (e) { return { error: toWireError(e) }; })
      .then(function (r) {
        self.incoming.delete(m.id);
        if (ctl && ctl.signal.aborted) return; // the caller no longer wants it
        try { self.send({ t: 'result', id: m.id, value: r.value, error: r.error }); }
        catch (x) { self.send({ t: 'result', id: m.id, error: { name: 'DataCloneError', message: T.notCloneable + ' result of "' + m.method + '"' } }); }
      });
  };
  Peer.prototype.onCancel = function (m) {
    var c = this.incoming.get(m.id);
    if (c) c.abort();
  };
  Peer.prototype.rejectAll = function (why) {
    this.pending.forEach(function (p) { p.reject(new Error(why)); });
    this.pending.clear();
    this.incoming.forEach(function (c) { if (c) c.abort(); });
    this.incoming.clear();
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

  var SHADOW = '<style>' + CSS + '</style><div class="wrap"><div class="skel" part="skeleton"></div>' +
    '<div class="err" part="error"><p class="msg"></p><div class="row"><button class="retry" type="button"></button>' +
    '<a class="open" target="_blank" rel="noopener"></a></div></div></div>';

  /* ---------------- Parent side: <mat-frame> ---------------- */
  var Base = global.HTMLElement || function () {};

  class MatFrameElement extends Base {
    static get observedAttributes() { return ['src', 'srcdoc', 'theme']; }

    constructor() {
      super();
      // Reuse a declarative shadow root rendered on the server (see matframe/server), else create one.
      this._root = this.shadowRoot || this.attachShadow({ mode: 'open' });
      this._root.innerHTML = SHADOW;
      this._wrap = this._root.querySelector('.wrap');
      this._root.querySelector('.retry').addEventListener('click', () => this.reload());
      this._frame = null;
      this._queue = [];
      this._conn = false;
      this._peer = new Peer((m) => this._send(m), (id) => this._unsend(id), 'notExposedParent');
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
      this._peer.rejectAll(T.removed);
    }

    attributeChangedCallback(name, oldV, newV) {
      if (!this._started || oldV === newV) return;
      if (name === 'theme') { if (this._conn) this._post({ t: 'theme', theme: newV }); }
      else this._start();
    }

    /* Public API */
    get state() { return this._st || 'idle'; }
    /** true once the child is connected and ready (after MatFrame.child.ready() if it deferred). */
    get ready() { return !!this._conn && !this._waiting; }
    /** true once the child has said hello: calls can be made, even if it is still preparing. */
    get connected() { return !!this._conn; }
    get errorReason() { return this._st === 'error' ? this._reason : null; }
    get contentWindow() { return this._frame ? this._frame.contentWindow : null; }

    /** Call a function exposed by the child. Returns a Promise. */
    call(method) { return this.request(method, Array.prototype.slice.call(arguments, 1)); }
    /** Like call(), with options: { signal: AbortSignal, timeout: ms }. */
    request(method, args, opts) {
      return this._peer.request(method, args, opts, +this.getAttribute('call-timeout') || 5000);
    }
    /** Expose functions the child can call. opts.origins limits which child origins may call them. */
    expose(handlers, opts) { this._peer.expose(handlers, opts); return this; }
    /** Send an event to the child (MatFrame.child.on(name, fn)). */
    emit(name, data) { this._send({ t: 'event', name: name, data: data }); }
    reload() { this._start(); }

    /* Internals */
    _uid() { return this.__uid || (this.__uid = ++seq); }
    _origins() { return list(this.getAttribute('origin')); }

    _start() {
      this._started = true;
      if (!this.hasAttribute('src') && !this.hasAttribute('srcdoc')) return; // stay idle until there is content
      this._conn = false;
      this._waiting = false;
      this._queue = [];
      this._childOrigin = null;
      this._frozen = false;
      this._run = null;
      this._peer.rejectAll(T.reloaded);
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
      var sbValue = sb === 'none' ? null : (SANDBOX[sb] != null ? SANDBOX[sb] : sb);
      if (sbValue != null) f.setAttribute('sandbox', sbValue);
      var o = this._origins();
      if (sbValue != null && !/allow-same-origin/.test(sbValue) && o.length && o.indexOf('*') < 0 && o.indexOf('null') < 0 && global.console) {
        warn('MF-SANDBOX', name(this) + ' origin="' + o.join(' ') + '" can never match: without allow-same-origin the child\'s origin is "null". Use sandbox="trusted" (safe for cross-origin content).');
      }
      f.title = this.getAttribute('title') || T.title;
      if (this.hasAttribute('allow')) f.setAttribute('allow', this.getAttribute('allow'));
      f.referrerPolicy = this.getAttribute('referrerpolicy') || 'strict-origin-when-cross-origin';
      f.setAttribute('part', 'frame');
      f.addEventListener('load', () => this._loaded(f));
      if (doc != null) f.srcdoc = doc; else if (src) f.src = src;
      this._frame = f;
      if (old) old.remove();
      this._wrap.insertBefore(f, this._wrap.firstChild);

      // Phase 1: the document has not loaded yet -> "slow"
      clearTimeout(this._timer);
      var ms = +this.getAttribute('timeout') || 10000;
      this._deadline = Date.now() + ms;
      this._timer = setTimeout(() => this._fail(T.slow, 'timeout'), ms);
    }

    _loaded(f) {
      if (f !== this._frame) return;
      if (!this.hasAttribute('handshake')) {
        clearTimeout(this._timer);
        if (this._st !== 'ready') this._state('ready');
      } else if (!this._conn && this._st !== 'error') {
        // Phase 2: the document loaded but has not said hello. A cooperating child says hello
        // at DOMContentLoaded, before load, so a short grace is enough -> "no-handshake".
        clearTimeout(this._timer);
        var grace = +this.getAttribute('handshake-grace') || 2000;
        var left = Math.max(0, Math.min(grace, this._deadline - Date.now()));
        this._timer = setTimeout(() => this._fail(T.noReply, 'no-handshake'), left);
      }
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
      if (!allowed(this._origins(), e.origin)) {
        this._trace('drop', m, e.origin, 'origin not allowed');
        warn('MF-ORIGIN', 'origin mismatch on ' + name(this) + ': expected ' + this._origins().join(' or ') + ', got ' + e.origin + '. Message ignored.', 'p' + this._uid() + e.origin);
        return;
      }
      if ((m.v || 1) !== PROTOCOL) {
        this._trace('drop', m, e.origin, 'protocol ' + m.v);
        warn('MF-PROTOCOL', 'protocol mismatch on ' + name(this) + ': parent speaks v' + PROTOCOL + ', child v' + m.v + '. Use the same MatFrame major version on both sides.', 'v' + this._uid());
        if (m.t === 'hello') { clearTimeout(this._timer); this._fail(T.protocol, 'protocol'); }
        return;
      }
      this._childOrigin = e.origin;
      this._trace('in', m, e.origin);

      switch (m.t) {
        case 'hello':
          this._conn = true; // a late hello also recovers from the fallback
          clearTimeout(this._timer);
          if (this.hasAttribute('theme')) this._post({ t: 'theme', theme: this.getAttribute('theme') });
          this._queue.splice(0).forEach((x) => this._post(x));
          if (m.deferred) {
            // Two-stage handshake: the child is alive (calls work) but still preparing.
            // Keep the skeleton up and give it ready-timeout ms to call MatFrame.child.ready().
            this._waiting = true;
            this._fire('mf-connect');
            if (this._st === 'error') this._state('loading');
            var rt = +this.getAttribute('ready-timeout') || 15000;
            this._timer = setTimeout(() => this._fail(T.slow, 'timeout'), rt);
          } else this._becomeReady();
          break;
        case 'ready':
          if (this._conn) { clearTimeout(this._timer); this._becomeReady(); }
          break;
        case 'height':
          if (this.hasAttribute('auto-height')) this._setHeight(m.h);
          break;
        case 'result': this._peer.onResult(m); break;
        case 'call': this._peer.onCall(m, e.origin, { frame: this }); break;
        case 'cancel': this._peer.onCancel(m); break;
        case 'event': this._fire('mf-message', { name: m.name, data: m.data }); break;
      }
    }

    _becomeReady() {
      this._waiting = false;
      this._state('ready');
      this._fire('mf-ready');
    }

    _send(m) {
      if (this._conn) { this._post(m); return; }
      if (typeof structuredClone === 'function') structuredClone(m); // throw now, not when the queue flushes
      this._queue.push(m);
      this._trace('queue', m, null);
    }
    _unsend(id) {
      if (this._conn) return false;
      var i = this._queue.findIndex((x) => x.t === 'call' && x.id === id);
      if (i > -1) this._queue.splice(i, 1);
      return true;
    }
    _post(m) {
      var w = this.contentWindow;
      if (!w) return;
      var o = this._origins();
      var to = this._childOrigin ? target(this._childOrigin)
        : (o.length === 1 && o[0] !== '*' ? o[0] : '*');
      m.__mf = 1;
      m.v = PROTOCOL;
      w.postMessage(m, to);
      this._trace('out', m, to);
    }

    /* With the debug attribute, every protocol message is reported as an mf-trace event (see matframe/devtools). */
    _trace(dir, m, origin, reason) {
      if (!this.hasAttribute('debug')) return;
      this._fire('mf-trace', { dir: dir, type: m.t, message: m, origin: origin, reason: reason || null, time: Date.now() });
    }

    _setHeight(h) {
      if (this._frozen) return;
      h = Math.ceil(+h || 0);
      // Feedback-loop guard: content sized to the frame (100vh + margin) grows forever.
      // A long, uninterrupted run of growth far beyond the screen stops auto-height with a warning.
      var now = Date.now();
      if (h > (this._h || 0)) {
        if (!this._run || now - this._run.t > 1000) this._run = { steps: 0, from: this._h || 0 };
        this._run.steps++; this._run.t = now;
        var limit = 3 * (global.innerHeight || 800);
        if (!this.hasAttribute('max-height') && this._run.steps >= 40 && h - this._run.from > limit) {
          this._frozen = true;
          warn('MF-LOOP', 'auto-height stopped on ' + name(this) + ' at ' + this._h + 'px: the embedded page keeps growing with the frame (often height: 100vh plus a margin). Fix the child CSS or set max-height.');
          this._fire('mf-resize-loop', { height: this._h });
          return;
        }
      } else this._run = null;
      var min = +this.getAttribute('min-height') || 0;
      var max = +this.getAttribute('max-height') || Infinity;
      h = Math.max(min, Math.min(max, h));
      if (h === this._h) return;
      this._h = h;
      this.style.height = h + 'px';
      this._fire('mf-resize', { height: h });
    }

    _state(s) { this._st = s; this.setAttribute('state', s); this._fire('mf-state', { state: s }); }

    _fail(msg, reason) {
      this._reason = reason;
      this._root.querySelector('.msg').textContent = msg;
      this._state('error');
      this._fire('mf-error', { message: msg, reason: reason });
    }

    _fire(name, detail) {
      this.dispatchEvent(new CustomEvent(name, { detail: detail || {}, bubbles: true, composed: true }));
    }
  }

  /* ---------------- Child side: MatFrame.child ---------------- */
  var child = {
    _ev: {}, _origins: [], _parentOrigin: null, _themeFns: [], _on: false, _deferred: false, _readySent: false,

    /** Call this inside the embedded page. opts.parentOrigins (or parentOrigin): allowed parent origins. */
    init: function (opts) {
      opts = opts || {};
      if (child._on || global.parent === global) return child;
      child._on = true;
      child._origins = list(opts.parentOrigins != null ? opts.parentOrigins : opts.parentOrigin);
      child._deferred = !!opts.deferReady && !child._readySent;

      global.addEventListener('message', function (e) {
        if (e.source !== global.parent) return;
        var m = e.data;
        if (!m || m.__mf !== 1) return;
        if (!allowed(child._origins, e.origin)) {
          warn('MF-ORIGIN', 'origin mismatch in the embedded page: expected parent ' + child._origins.join(' or ') + ', got ' + e.origin + '. Message ignored.', 'c' + e.origin);
          return;
        }
        if ((m.v || 1) !== PROTOCOL) {
          warn('MF-PROTOCOL', 'protocol mismatch in the embedded page: child speaks v' + PROTOCOL + ', parent v' + m.v + '. Use the same MatFrame major version on both sides.', 'cv');
          return;
        }
        child._parentOrigin = e.origin;
        if (m.t === 'theme') {
          if (m.theme) document.documentElement.dataset.theme = m.theme;
          child._themeFns.forEach(function (fn) { fn(m.theme); });
        } else if (m.t === 'call') child._peer.onCall(m, e.origin, {});
        else if (m.t === 'result') child._peer.onResult(m);
        else if (m.t === 'cancel') child._peer.onCancel(m);
        else if (m.t === 'event') (child._ev[m.name] || []).forEach(function (fn) { fn(m.data); });
      });

      var go = function () {
        // Measure at most once per frame and only post real changes, so layout shifts can't ping-pong.
        var last = -1, queued = false;
        var measure = function () {
          queued = false;
          var h = Math.ceil(document.documentElement.getBoundingClientRect().height);
          if (h !== last) { last = h; child._post({ t: 'height', h: h }); }
        };
        var report = function () {
          if (queued) return;
          queued = true;
          (global.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(measure);
        };
        if ('ResizeObserver' in global) {
          var ro = new ResizeObserver(report);
          ro.observe(document.documentElement);
          if (document.body) ro.observe(document.body);
        }
        global.addEventListener('load', report);
        measure();
        child._helloSent = true;
        child._post(child._deferred && !child._readySent ? { t: 'hello', lib: VERSION, deferred: true } : { t: 'hello', lib: VERSION });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
      return child;
    },
    /** Expose functions the parent can call. opts.origins limits which parent origins may call them. */
    expose: function (h, opts) { child._peer.expose(h, opts); return child; },
    /** With init({ deferReady: true }): tell the parent the page is ready to be shown. */
    ready: function () {
      if (child._readySent) return child;
      child._readySent = true;
      if (child._helloSent && child._deferred) child._post({ t: 'ready' }); // otherwise the hello itself says ready
      return child;
    },
    call: function (method) { return child.request(method, Array.prototype.slice.call(arguments, 1)); },
    /** Like call(), with options: { signal: AbortSignal, timeout: ms }. Default timeout 10 s, 0 = none. */
    request: function (method, args, opts) { return child._peer.request(method, args, opts, 10000); },
    emit: function (name, data) { child._post({ t: 'event', name: name, data: data }); },
    on: function (name, fn) { (child._ev[name] = child._ev[name] || []).push(fn); return child; },
    onTheme: function (fn) { child._themeFns.push(fn); return child; },
    _post: function (m) {
      m.__mf = 1;
      m.v = PROTOCOL;
      if (child._parentOrigin) { global.parent.postMessage(m, target(child._parentOrigin)); return; }
      var o = child._origins;
      // Before the parent has spoken, post to each allowed origin: the browser drops the ones that don't match.
      if (!o.length || o.indexOf('*') > -1) global.parent.postMessage(m, '*');
      else o.forEach(function (origin) { global.parent.postMessage(m, origin); });
    }
  };
  child._peer = new Peer(function (m) { child._post(m); }, function () { return false; }, 'notExposedChild');

  if (global.customElements && !global.customElements.get('mat-frame')) {
    global.customElements.define('mat-frame', MatFrameElement);
  }
  global.MatFrame = { version: VERSION, protocol: PROTOCOL, shadowHTML: function () { return SHADOW; }, Element: MatFrameElement, child: child, sandbox: SANDBOX, strings: T };
  if (typeof module === 'object' && module.exports) module.exports = global.MatFrame;
})(typeof window !== 'undefined' ? window : {}); // on the server: a private object, no globals touched
