/*! MatFrame devtools — live protocol overlay for development. MIT. https://github.com/bossartemii/matframe
 *
 * Add the `debug` attribute to any <mat-frame>, then load this file (never in production):
 *   <script src="https://cdn.jsdelivr.net/npm/matframe@0.1/matframe.devtools.js"></script>
 *   or: import 'matframe/devtools';
 * A panel lists every message in and out, queued calls, dropped messages with the reason, state changes and errors.
 */
(function (global) {
  'use strict';
  if (typeof document === 'undefined' || global.__matframeDevtools) return;
  global.__matframeDevtools = true;

  var MAX = 300;
  var t0 = Date.now();
  var host, list, count, paused = false, rows = 0;

  var CSS = [
    ':host{all:initial;position:fixed;right:12px;bottom:12px;z-index:2147483647;width:min(420px,calc(100vw - 24px));',
    'font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#e7ecef}',
    '.p{background:#121417;border:1px solid #2c3238;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);overflow:hidden}',
    'header{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#1b1f23;border-bottom:1px solid #2c3238}',
    'header b{font:600 12px system-ui,sans-serif;flex:1}header b i{font-style:normal;color:#8b96a0;font-weight:400}',
    'button{all:unset;cursor:pointer;padding:3px 8px;border-radius:6px;background:#2a3036;color:#e7ecef;font:11px system-ui,sans-serif}',
    'button:focus-visible{outline:2px solid #e8251a}',
    'ul{list-style:none;margin:0;padding:0;max-height:min(320px,45vh);overflow:auto}',
    '.p.min ul{display:none}',
    'li{display:grid;grid-template-columns:52px 18px minmax(0,1fr);gap:6px;padding:4px 10px;border-bottom:1px solid #1f2428;cursor:pointer}',
    'li:hover{background:#181c20}li .t{color:#6f7a84;text-align:right}li .d{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    'li.open .d{white-space:pre-wrap;word-break:break-all}',
    '.out .a{color:#6cb4ff}.in .a{color:#5fd38d}.queue .a{color:#e0a400}.drop,.error{background:#2a1416}.drop .a,.error .a{color:#ff6b61}',
    '.state .a,.loop .a{color:#c792ea}.f{color:#8b96a0}.k{color:#fff}',
    '.empty{padding:12px 10px;color:#8b96a0;font-family:system-ui,sans-serif}'
  ].join('');

  var ARROW = { out: '\u2192', in: '\u2190', queue: '\u29d7', drop: '\u2715', state: '\u25cf', error: '!', loop: '\u21bb' };

  function label(frame) {
    if (frame.id) return '#' + frame.id;
    var all = document.querySelectorAll('mat-frame');
    return 'mat-frame[' + Array.prototype.indexOf.call(all, frame) + ']';
  }

  function summary(m) {
    if (!m) return '';
    switch (m.t) {
      case 'call': return m.method + '(' + (m.args || []).length + ' args) #' + m.id;
      case 'result': return '#' + m.id + (m.error ? ' \u2715 ' + (m.error.name || 'Error') + ': ' + (m.error.message || m.error) : ' \u2713');
      case 'cancel': return '#' + m.id;
      case 'height': return m.h + 'px';
      case 'event': return m.name;
      case 'theme': return String(m.theme);
      case 'hello': return 'lib ' + (m.lib || '?') + (m.deferred ? ' \u00b7 deferred' : '');
      default: return '';
    }
  }

  function ensure() {
    if (host) return;
    host = document.createElement('div');
    host.setAttribute('data-matframe-devtools', '');
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style><div class="p"><header><b>MatFrame devtools <i>0</i></b>' +
      '<button data-a="pause" type="button">Pause</button><button data-a="clear" type="button">Clear</button>' +
      '<button data-a="min" type="button">\u2013</button></header><ul><li class="empty">Waiting for messages\u2026</li></ul></div>';
    list = root.querySelector('ul');
    count = root.querySelector('i');
    var panel = root.querySelector('.p');
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) {
        var a = b.getAttribute('data-a');
        if (a === 'clear') { list.textContent = ''; rows = 0; count.textContent = '0'; }
        if (a === 'pause') { paused = !paused; b.textContent = paused ? 'Resume' : 'Pause'; }
        if (a === 'min') { panel.classList.toggle('min'); b.textContent = panel.classList.contains('min') ? '+' : '\u2013'; }
        return;
      }
      var li = e.target.closest('li');
      if (li && li.dataset.full) {
        li.classList.toggle('open');
        li.querySelector('.d').textContent = li.classList.contains('open') ? li.dataset.full : li.dataset.short;
      }
    });
    (document.body || document.documentElement).appendChild(host);
  }

  function add(kind, frame, text, full) {
    if (paused) return;
    ensure();
    var empty = list.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    li.className = kind;
    var t = document.createElement('span'); t.className = 't'; t.textContent = ((Date.now() - t0) / 1000).toFixed(2) + 's';
    var a = document.createElement('span'); a.className = 'a'; a.textContent = ARROW[kind] || '\u00b7'; a.title = kind;
    var d = document.createElement('span'); d.className = 'd';
    var short = label(frame) + '  ' + text;
    d.textContent = short;
    li.dataset.short = short;
    if (full) li.dataset.full = short + '\n' + full;
    li.append(t, a, d);
    list.appendChild(li);
    rows++;
    count.textContent = String(rows);
    while (list.children.length > MAX) list.firstElementChild.remove();
    list.scrollTop = list.scrollHeight;
  }

  function json(v) { try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); } }

  function debugFrame(e) {
    var f = e.composedPath ? e.composedPath()[0] : e.target;
    return f && f.localName === 'mat-frame' && f.hasAttribute('debug') ? f : null;
  }

  document.addEventListener('mf-trace', function (e) {
    var f = debugFrame(e); if (!f) return;
    var d = e.detail || {};
    var m = d.message || {};
    var text = (m.t || '?') + ' ' + summary(m) + (d.reason ? '  \u2014 ' + d.reason : '') + (d.dir === 'in' || d.dir === 'drop' ? '  from ' + (d.origin === 'null' ? 'null (sandboxed)' : d.origin) : '');
    add(d.dir, f, text, json(m));
  }, true);
  document.addEventListener('mf-state', function (e) {
    var f = debugFrame(e); if (f) add('state', f, 'state \u2192 ' + e.detail.state);
  }, true);
  document.addEventListener('mf-error', function (e) {
    var f = debugFrame(e); if (f) add('error', f, 'fallback: ' + e.detail.reason, e.detail.message);
  }, true);
  document.addEventListener('mf-resize-loop', function (e) {
    var f = debugFrame(e); if (f) add('loop', f, 'resize loop stopped at ' + e.detail.height + 'px');
  }, true);

  global.MatFrameDevtools = {
    /** Show the panel now, even before the first message. */
    open: function () { ensure(); },
    clear: function () { if (list) { list.textContent = ''; rows = 0; count.textContent = '0'; } },
    /** Remove the panel. It comes back with the next message from a debug frame. */
    close: function () { if (host) { host.remove(); host = list = count = null; rows = 0; } }
  };
})(typeof window !== 'undefined' ? window : this);
