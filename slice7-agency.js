/*
 * slice7-agency.js — helpers of the agency portal's slice 7 pages (Timesheets, Requests). Hand-written, this repository only.
 * Load after slice7-proto.js. Data and rules come from S7; this file draws. Kernel look: Inter, slate, design-tokens §5 and §6.
 */
(function () {
  'use strict';
  var A7 = window.A7 = {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  A7.esc = esc;
  A7.q = function (n) { return new URLSearchParams(location.search).get(n); };
  A7.state = function () { return document.body.getAttribute('data-s1-state') || 'default'; };
  A7.ready = function (fn) { document.addEventListener('s1:ready', function () { fn(A7.state()); document.addEventListener('s1:state', function () { fn(A7.state()); }); }); };

  // plain CSS, so the Tailwind CDN cannot drop it: slice 4's Shift looks (the other portals' grid), the bottom sheets, the drawer
  var css = '.a7-morning{background:radial-gradient(circle at 100% 100%,#ffe27a 0,rgba(255,226,122,.9) 6px,rgba(255,226,122,0) 15px),linear-gradient(120deg,#c4e7fb 0%,#e2f5ff 55%,#e6faf0 100%)}' +
    '.a7-afternoon{background:radial-gradient(circle at 100% 0,#fffdf2 0,#fff0a8 8px,rgba(255,240,168,0) 20px),linear-gradient(120deg,#ffcf82 0%,#ffe3ab 50%,#fff4d6 100%)}' +
    '.a7-night{background:radial-gradient(circle at calc(100% - 9px) 9px,#fff 0,#dbe3ef 3px,#aab6cc 4.5px,rgba(170,182,204,0) 5.5px),radial-gradient(1.4px 1.4px at 18% 30%,#fff,transparent),radial-gradient(1.2px 1.2px at 58% 62%,#fff,transparent),radial-gradient(1px 1px at 38% 80%,#cbd5e1,transparent),linear-gradient(120deg,#101a33 0%,#22304f 60%,#3a4a72 100%)}' +
    '.a7-hatch{background-image:repeating-linear-gradient(135deg,rgba(148,163,184,.18) 0 4px,transparent 4px 8px)}' +
    '.a7-skel{display:block;border-radius:6px;background:linear-gradient(90deg,#f1f5f9,#e2e8f0,#f1f5f9);background-size:200% 100%;animation:a7sh 1.2s infinite}@keyframes a7sh{from{background-position:200% 0}to{background-position:-200% 0}}' +
    '.a7-dlg{max-width:480px;max-height:calc(100vh - 32px);display:flex;flex-direction:column}' +
    '.a7-panel{position:fixed;top:0;right:0;height:100%;width:400px;max-width:100vw;background:#fff;z-index:56;box-shadow:0 25px 50px -12px rgba(0,0,0,.35);display:flex;flex-direction:column}' +
    '.a7-dlg [data-err]{color:#b91c1c!important;font-size:12px!important;font-weight:500;margin-top:4px!important}.a7-dlg [id$="-h"]{color:#64748b!important;font-size:12px!important;margin-top:4px!important}.a7-dlg label,.a7-dlg .a7-lab{color:#334155!important;font-size:12px!important;font-weight:600;margin-bottom:6px!important}' +
    '@media (max-width:639px){.a7-scrim{align-items:flex-end!important;padding:0!important}.a7-dlg{max-width:none;max-height:92vh;border-radius:16px 16px 0 0!important}.a7-dlg .s1-dlg-foot{flex-direction:column-reverse}.a7-dlg .s1-dlg-foot .s1-btn{width:100%}' +
    '.a7-panel{top:auto;bottom:0;height:85%;width:100%;border-radius:16px 16px 0 0}#notif-drawer{top:auto!important;bottom:0;height:85%!important;border-radius:16px 16px 0 0}}' +
    // the week grid: the day columns share the spare width, and a cell lays itself out by its own width (never below 96 px)
    '.a7-grid{width:100%;table-layout:fixed;min-width:var(--a7-min)}.a7-grid .c-who{width:124px}.a7-grid .c-tot{width:72px}.a7-grid .c-pay{width:112px}.a7-grid{--a7-min:980px}' +
    '@media (min-width:768px){.a7-grid .c-who{width:176px}.a7-grid{--a7-min:1032px}}@media (min-width:1536px){.a7-grid .c-who{width:220px}.a7-grid .c-tot{width:88px}.a7-grid .c-pay{width:150px}}@media (min-width:1920px){.a7-grid .c-who{width:260px}.a7-grid .c-pay{width:190px}}' +
    '.a7-cell{container-type:inline-size}.a7-bk{margin-top:6px}.a7-bk p{margin-bottom:2px}.a7-acts{display:grid;gap:6px;margin-top:6px}.a7-act{min-height:36px}' +
    '@container (min-width:128px){.a7-bk{display:flex;align-items:center;gap:6px}.a7-bk p{margin:0}}@container (min-width:190px){.a7-acts{grid-template-columns:repeat(auto-fit,minmax(88px,1fr))}}' +
    // from a tablet up the grid scrolls inside its card, so the day headings and the candidates stay in view
    // a focused button is never left under the candidate column or the day headings
    '.a7-frame{scroll-padding-left:132px}@media (min-width:768px){.a7-frame{scroll-padding:72px 8px 8px 184px}}@media (min-width:1536px){.a7-frame{scroll-padding-left:228px}}@media (min-width:1920px){.a7-frame{scroll-padding-left:268px}}' +
    '.a7-opt[aria-selected=true]{background:#eff6ff;font-weight:600}.a7-opt.on{background:#dbeafe}@media (max-height:520px){.a7-opts{max-height:none!important}}' +
    '@media (min-width:768px){.a7-frame{max-height:calc(100vh - 150px);min-height:320px;overflow:auto}.a7-frame thead th{position:sticky;top:0;z-index:15}.a7-frame thead th:first-child{z-index:25}}' +
    '@media (max-width:359px){.a7-tile i{display:none}}#notif-drawer.translate-x-full{box-shadow:none;visibility:hidden}.a7-more{position:absolute;top:0;right:0;bottom:0;width:28px;z-index:16;pointer-events:none;background:linear-gradient(90deg,rgba(15,23,42,0),rgba(15,23,42,.16));opacity:0;transition:opacity .15s}.a7-more.on{opacity:1}.a7-more.l{right:auto;left:124px;width:20px;background:linear-gradient(270deg,rgba(15,23,42,0),rgba(15,23,42,.16))}@media (min-width:768px){.a7-more.l{left:176px}}@media (min-width:1536px){.a7-more.l{left:220px}}@media (min-width:1920px){.a7-more.l{left:260px}}' +
    '@media (prefers-reduced-motion:reduce){.a7-skel{animation:none}}[hidden]{display:none!important}';
  var st = document.createElement('style'); st.id = 'a7-css'; st.textContent = css; document.head.appendChild(st);

  var C = A7.C = {
    sec: 'inline-flex items-center justify-center gap-2 bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600 rounded-lg px-3 py-2 text-xs font-semibold transition-colors min-h-[38px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1',
    input: 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-600/20',
    card: 'bg-white rounded-2xl border border-slate-200 shadow-sm',
    th: 'px-3 xl:px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider',
    td: 'px-3 xl:px-4 py-3 text-sm text-slate-700 align-top',
    label: 'block text-xs font-semibold text-slate-700 mb-1.5',
    link: 'text-blue-700 hover:text-blue-900 hover:underline font-semibold rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1'
  };

  // ---------- badges (design-tokens §5 buckets): the word and its icon carry the meaning ----------
  var BUCKET = { neutral: 'bg-slate-100 text-slate-700 border-slate-200', info: 'bg-blue-50 text-blue-700 border-blue-200', waiting: 'bg-amber-50 text-amber-700 border-amber-200', good: 'bg-emerald-50 text-emerald-700 border-emerald-200', bad: 'bg-red-50 text-red-700 border-red-200', closed: 'bg-slate-100 text-slate-600 border-slate-200' };
  var WORD = {
    'Booked': ['info', 'fa-calendar-check'], 'Not Booked': ['neutral', 'fa-minus'],
    'Pending client approval': ['waiting', 'fa-hourglass-half'], 'To be discussed': ['waiting', 'fa-comments'], 'Pending': ['waiting', 'fa-hourglass-half'],
    'Approved': ['good', 'fa-circle-check'], 'Denied': ['bad', 'fa-circle-xmark'], 'Rejected': ['bad', 'fa-circle-xmark'],
    'Withdrawn': ['closed', 'fa-rotate-left'], 'Rejected (outside cutoff)': ['closed', 'fa-calendar-xmark'],
    'Worked': ['good', 'fa-check'], 'Sick Leave': ['waiting', 'fa-notes-medical'], 'Holiday': ['info', 'fa-umbrella-beach'], 'No-show': ['bad', 'fa-user-xmark'],
    'Draft': ['neutral', 'fa-file-pen'], 'Submitted': ['info', 'fa-paper-plane'], 'Invoiced': ['closed', 'fa-file-invoice'], 'Adjusted': ['closed', 'fa-pen-to-square'],
    'Awaiting agency': ['waiting', 'fa-hourglass-half'], 'Justified': ['good', 'fa-circle-check'], 'Overridden by Abstract': ['neutral', 'fa-user-shield'],
    'Day has passed': ['neutral', 'fa-clock-rotate-left'], 'Correction requested': ['waiting', 'fa-user-pen']
  };
  A7.badge = function (s, small) { var w = WORD[s] || ['neutral', 'fa-circle']; return '<span class="inline-flex items-center gap-1.5 border rounded-full font-semibold ' + (s.length > 20 ? 'rounded-2xl ' : 'whitespace-nowrap ') + (small ? 'px-2 py-0.5 text-[11px] ' : 'px-2.5 py-1 text-xs ') + BUCKET[w[0]] + '"><i class="fa-solid ' + w[1] + ' text-[10px]" aria-hidden="true"></i>' + esc(s) + '</span>'; };
  // the same badge inside a 96 px day cell: it wraps instead of widening the column
  A7.cellBadge = function (s, text) { var w = WORD[s]; return '<span class="flex w-fit max-w-full items-start gap-1 rounded-lg border px-1 py-1 text-[11px] font-semibold leading-tight tracking-tight ' + BUCKET[w[0]] + '"><i class="fa-solid ' + w[1] + ' text-[9px] mt-[2px]" aria-hidden="true"></i><span class="min-w-0">' + esc(text || s) + '</span></span>'; };
  A7.skel = function (w, h) { return '<span class="a7-skel" style="width:' + w + ';height:' + (h || 12) + 'px"></span>'; };
  A7.banner = function (tone, html) { var t = { error: ['border-red-200 bg-red-50 text-red-800', 'fa-circle-exclamation'], warning: ['border-amber-200 bg-amber-50 text-amber-800', 'fa-triangle-exclamation'], info: ['border-blue-200 bg-blue-50 text-blue-800', 'fa-circle-info'] }[tone]; return '<div class="flex gap-3 rounded-xl border px-4 py-3 text-sm ' + t[0] + '" role="' + (tone === 'error' ? 'alert' : 'status') + '"><i class="fa-solid ' + t[1] + ' mt-0.5" aria-hidden="true"></i><div class="min-w-0">' + html + '</div></div>'; };
  A7.empty = function (icon, title, cta) { return '<div class="' + C.card + ' px-6 py-12 text-center"><div class="w-14 h-14 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4"><i class="fa-solid ' + icon + ' text-xl" aria-hidden="true"></i></div><h2 class="text-base font-bold text-slate-900">' + esc(title) + '</h2>' + (cta ? '<div class="mt-5">' + cta + '</div>' : '') + '</div>'; };
  A7.error = function (what) { return '<div class="' + C.card + ' px-6 py-12 text-center" role="alert"><div class="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4"><i class="fa-solid fa-triangle-exclamation text-xl" aria-hidden="true"></i></div><h2 class="text-base font-bold text-slate-900">We couldn’t load ' + esc(what) + '</h2><p class="text-sm text-slate-600 mt-1">Something went wrong on our side.</p><button type="button" class="' + C.sec + ' mt-5" onclick="S1.setState(\'default\')"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Retry</button></div>'; };
  // one error line under a field, in the words the portal's shipped forms use
  A7.setErr = function (box, msg) { var i = box.querySelector('textarea,input,[role=radiogroup]'), e = box.querySelector('[data-err]'); e.textContent = msg || ''; e.style.display = msg ? '' : 'none'; if (i) { i.classList.toggle('border-red-400', !!msg); if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); if (!e.id) { e.id = i.id + '-e'; i.setAttribute('aria-describedby', ((i.getAttribute('aria-describedby') || '') + ' ' + e.id).trim()); } } };
  A7.textarea = function (id, label, help, value) { return '<div data-field="' + id + '"><label for="' + id + '" class="' + C.label + '">' + label + '</label><textarea id="' + id + '" rows="3" aria-describedby="' + id + '-h" class="' + C.input + '">' + esc(value || '') + '</textarea><p id="' + id + '-h" class="text-xs text-slate-500 mt-1">' + esc(help) + '</p><p data-err role="alert" class="text-xs font-medium text-red-700 mt-1" style="display:none"></p></div>'; };

  // ---------- focus: Tab stays inside, Escape closes, focus returns to the button that opened it ----------
  function behave(el, scrim, close) {
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(el.querySelectorAll('button,textarea,input,select,a[href]'), function (n) { return !n.disabled && n.offsetParent !== null; }), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    });
    scrim.addEventListener('click', function (e) { if (e.target === scrim) close(); });
  }
  var open = [];
  A7.closeAll = function () { open.slice().forEach(function (c) { c(true); }); };
  A7.back = null;                                                   // a page may name where focus goes once its rows are redrawn
  function returnFocus(last) { var t = A7.back && A7.back(); if (!t && last && document.contains(last)) t = last; if (t && t.focus) t.focus(); }
  // o: title, body (html), foot (html; [data-x] closes)
  A7.dialog = function (o) {
    var last = document.activeElement, s = document.createElement('div'); s.className = 's1-scrim a7-scrim'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-labelledby', 'a7-dlg-t');
    s.innerHTML = '<div class="s1-dialog a7-dlg"><div class="px-5 pt-5 pb-2 overflow-y-auto"><h2 id="a7-dlg-t">' + esc(o.title) + '</h2><div data-banner class="mt-3" hidden></div><div data-body class="mt-2 flex flex-col gap-4">' + o.body + '</div></div><div class="s1-dlg-foot" data-foot>' + o.foot + '</div></div>';
    var api = { el: s, q: function (x) { return s.querySelector(x); } };
    var close = api.close = function (quiet) { s.remove(); open = open.filter(function (c) { return c !== close; }); if (quiet !== true) returnFocus(last); };
    api.banner = function (tone, text) { var b = s.querySelector('[data-banner]'); b.hidden = !text; b.innerHTML = text ? A7.banner(tone, esc(text)) : ''; };
    api.wire = function () { s.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = close; }); };
    document.body.appendChild(s); open.push(close); behave(s, s, close); api.wire();
    var f = s.querySelector('textarea,input,select') || s.querySelector('[data-ok]') || s.querySelector('button'); if (f) f.focus();
    return api;
  };
  A7.btn = function (label, kind, attrs) { return '<button type="button" class="s1-btn' + (kind === 'pri' ? ' s1-btn-primary' : '') + '" ' + (attrs || '') + '>' + esc(label) + '</button>'; };
  A7.drawer = function (o) {
    var last = document.activeElement, wrap = document.createElement('div');
    wrap.innerHTML = '<div class="s1-drawer-scrim open"></div><aside class="a7-panel font-inter" role="dialog" aria-modal="true" aria-labelledby="a7-dr-t"><div class="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-200"><div class="min-w-0"><h2 id="a7-dr-t" class="text-base font-bold text-slate-900">' + esc(o.title) + '</h2>' + (o.sub ? '<p class="text-xs text-slate-500 mt-0.5">' + o.sub + '</p>' : '') + '</div><button type="button" data-x aria-label="Close" class="w-9 h-9 flex-shrink-0 rounded-lg text-slate-500 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">' + o.body + '</div>' + (o.foot ? '<div class="px-5 py-4 border-t border-slate-200 flex flex-col gap-2">' + o.foot + '</div>' : '') + '</aside>';
    document.body.appendChild(wrap);
    var close = function (quiet) { wrap.remove(); open = open.filter(function (c) { return c !== close; }); if (quiet !== true) { returnFocus(last); if (o.onClose) o.onClose(); } };
    open.push(close); behave(wrap.querySelector('aside'), wrap.firstChild, close);
    wrap.querySelector('[data-x]').onclick = close; wrap.querySelector('[data-x]').focus();
    return { el: wrap, close: close };
  };
  A7.dl = function (rows) { return '<dl class="grid grid-cols-2 gap-x-4 gap-y-3">' + rows.map(function (r) { return '<div class="min-w-0' + (r[2] ? ' col-span-2' : '') + '"><dt class="text-xs font-medium text-slate-500">' + esc(r[0]) + '</dt><dd class="text-sm text-slate-800 mt-0.5 break-words">' + r[1] + '</dd></div>'; }).join('') + '</dl>'; };

  // ---------- the confirmations both pages use ----------
  A7.withdrawChange = function (c, done) {
    var dl = A7.dialog({ title: 'Withdraw this request?', body: '<p>The day stays Booked. ' + esc(c.clientName) + ' is told.</p>', foot: A7.btn('Keep it', '', 'data-x') + A7.btn('Withdraw request', 'pri', 'data-ok') });
    dl.q('[data-ok]').onclick = function () { S7.act.withdrawChange(c.id); dl.close(true); done(); };
    return dl;
  };
  A7.withdrawCorrection = function (c, done) {
    var dl = A7.dialog({ title: 'Withdraw request ' + c.reference + '?', body: '<p>The day keeps its recorded role. ' + esc(c.clientName) + ' is told.</p>', foot: A7.btn('Keep it', '', 'data-x') + A7.btn('Withdraw correction', 'pri', 'data-ok') });
    dl.q('[data-ok]').onclick = function () { S7.act.withdrawCorrection(c.id); dl.close(true); done(); };
    return dl;
  };

  // a wide table says there is more to either side: the edge shades until its end is reached
  A7.more = function (frame) { var c = frame.parentNode.querySelector('.a7-more'), l = frame.parentNode.querySelector('.a7-more.l'); function f() { l.classList.toggle('on', frame.scrollLeft > 2); c.classList.toggle('on', frame.scrollLeft + frame.clientWidth < frame.scrollWidth - 2); } if (!frame._more) { frame._more = 1; frame.addEventListener('scroll', f); frame.addEventListener('focusin', function (e) { if (!e.target.closest('td')) return; var r = e.target.getBoundingClientRect(), b = frame.getBoundingClientRect(), x = b.left + frame.querySelector('thead th').offsetWidth + 8; if (r.left < x) frame.scrollLeft -= x - r.left; else if (r.right > b.right - 8) frame.scrollLeft += r.right - b.right + 8; }); window.addEventListener('resize', f); } f(); };
  // after a page change: the list's top in view (only the page area scrolls, never the document) and focus on the new page's button
  A7.paged = function (top) { var m = document.getElementById('main'); m.scrollTop += top.getBoundingClientRect().top - m.getBoundingClientRect().top - 16; var b = Array.prototype.filter.call(top.querySelectorAll('[aria-current=page]'), function (x) { return x.offsetParent; })[0]; if (b) b.focus({ preventScroll: true }); };
  // the portal's pager (conventions §4.3), on the kernel look
  A7.pager = function (host, total, page, per, go) {
    var pages = Math.max(1, Math.ceil(total / per)), nums = '';
    var btn = function (p, label, cur, dis, name) { return '<button type="button" data-p="' + p + '"' + (dis ? ' disabled' : '') + (name ? ' aria-label="' + name + '"' : '') + (cur ? ' aria-current="page"' : '') + ' class="min-w-[36px] h-9 px-2 rounded-lg border text-xs font-semibold ' + (cur ? 'bg-blue-700 text-white border-blue-700' : dis ? 'border-slate-200 text-slate-300' : 'border-slate-200 text-slate-700 hover:border-blue-300') + ' focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">' + label + '</button>'; };
    for (var p = 1; p <= pages; p++) nums += btn(p, p, p === page);
    host.innerHTML = '<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 text-xs text-slate-600"><span>Showing ' + ((page - 1) * per + 1) + ' to ' + Math.min(total, page * per) + ' of ' + total + ' entries</span><div class="flex gap-1">' + btn(page - 1, '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>', false, page <= 1, 'Previous page') + nums + btn(page + 1, '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>', false, page >= pages, 'Next page') + '</div></div>';
    host.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { go(Number(b.dataset.p)); }; });
  };
})();
