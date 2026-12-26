/*
 * slice7-look.js — the kernel's visual refresh (project-docs docs/kernel/design-tokens.md, K72, 2026-12-25) for these prototypes.
 * It holds in the slices 1 to 7 view and the full product. The slice 1 to 6 views keep the look they were approved with, so the
 * refresh cannot simply replace the pages' own values here; the app takes it through its theme, as K72 §10 says.
 * Load in <head>, right after tailwind.config. The same file serves the three design repositories.
 */
(function () {
  'use strict';
  var was = window.tailwind && window.tailwind.config, root = document.documentElement;
  function on() { var m = null; try { m = localStorage.getItem('s1-mode'); } catch (e) { /* no storage: the full product */ } return ['on', 's2', 's3', 's4', 's5', 's6'].indexOf(m) < 0; }
  var FACE = "'Source Sans 3', sans-serif";
  // the pages still in the first export's theme (Sora and Manrope, gray, its own status colours) take the kernel's faces and ramps
  var SLATE = { 50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1', 400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155', 800: '#1e293b', 900: '#0f172a' };
  function theme() {
    var ex = (was.theme && was.theme.extend) || {}, c = ex.colors || {}, first = !!c.lightbg, face = ['Source Sans 3', 'sans-serif'];
    return Object.assign({}, was, { theme: Object.assign({}, was.theme, { extend: Object.assign({}, ex, {
      fontFamily: { inter: face, sora: face, manrope: face },
      colors: first ? Object.assign({}, c, { gray: SLATE, lightbg: SLATE[100], success: '#047857', warning: '#b45309' }) : c,
      fontSize: { xs: ['0.8125rem', '1rem'], sm: ['0.9375rem', '1.25rem'], base: ['1.0625rem', '1.5rem'], lg: ['1.375rem', '1.75rem'], xl: ['1.375rem', '1.75rem'], '2xl': ['1.875rem', '2.25rem'], '3xl': ['1.875rem', '2.25rem'] }
    }) }) });
  }
  var K = 'html.k72 ', W = ':not(i):not(svg)';
  var css = [
    K + ':is(body,h1,h2,h3,h4,h5,h6){font-family:' + FACE + '}' + K + 'body{font-family:' + FACE + ';font-size:.9375rem;line-height:1.25rem}',
    // no word under 13px; the small sizes stay for glyphs
    K + ':is(.text-\\[8px\\],.text-\\[9px\\],.text-\\[10px\\],.text-\\[11px\\],[style*="font-size:10px"],[style*="font-size:11px"],[style*="font-size:12px"])' + W + '{font-size:.8125rem!important;line-height:1rem}',
    // solid brand colours
    K + '[style*="linear-gradient(135deg"][style*="#1D4ED8"]{background:#1d4ed8!important}',
    K + ':is(a,button)[style*="linear-gradient(135deg"][style*="#1D4ED8"]:hover{background:#1e40af!important;filter:none}',
    K + '[style*="linear-gradient(180deg, #0f1a3e"]{background:#172554!important}',
    K + 'nav a[style*="rgba(29,78,216,0.5)"]{background:#1d3fa4!important;border-color:transparent!important}',
    K + 'nav a[style*="rgba(29,78,216,0.5)"] i{color:#fff!important}' + K + 'nav a[style*="rgba(29,78,216,0.5)"] .bg-blue-400{background:#d4dcf5!important}',
    K + '.text-white\\/60{color:#d4dcf5}' + K + ':is(.text-white\\/50,.text-white\\/40,.text-white\\/30){color:#a9b9eb}' + K + '.text-white\\/60:hover{color:#fff}',
    // the first export's sidebar: the same navy, active item and greys as the kernel's
    K + '#sidebar nav a.bg-blue{background:#1d3fa4!important;border-color:transparent!important;font-weight:600}' + K + '#sidebar nav a.bg-blue i{color:#fff!important}' + K + '#sidebar nav a.bg-blue::after{content:"";margin-left:auto;width:6px;height:6px;border-radius:9999px;background:#d4dcf5}',
    K + '#sidebar :is(.text-gray-300,.text-gray-200){color:#d4dcf5}' + K + '#sidebar :is(.text-gray-400,.text-gray-500,.text-gray-600,.text-slate-400,.text-slate-500):not(#z){color:#a9b9eb!important}',
    // text greys: slate-600 or darker for words, slate-500 for glyphs
    K + ':is(.text-slate-500,.text-slate-400,.text-gray-500,.text-gray-400)' + W + ':not(:disabled):not([aria-hidden=true]){color:#475569}' + K + 'i:is(.text-slate-400,.text-gray-400){color:#64748b}' + K + '.text-danger{color:#b91c1c}',
    K + '::placeholder{color:#64748b!important;opacity:1}',
    // the line under the page's title; field labels
    K + '#header h1~p,' + K + '#header div:has(>h1)~p{font-size:.9375rem;line-height:1.25rem;font-weight:500;color:#475569}',
    K + 'label.text-xs:is(.font-semibold,.font-medium):not(:has(input)),' + K + '.s1-field span{font-size:.9375rem!important;line-height:1.25rem;font-weight:600;color:#0f172a!important}',
    // fields
    K + ':is(input:not([type=checkbox],[type=radio]),select,textarea).border,' + K + ':is(div,label).border:has(>input.bg-transparent),' + K + '.s1-field textarea{border-color:#7c8ba1;background-color:#f8fafc}' + K + '.border.bg-transparent{background-color:#f8fafc}',
    K + ':is(input:not([type=checkbox],[type=radio]),select,textarea).border:focus,' + K + ':is(div,label).border:has(>input.bg-transparent:focus),' + K + '.s1-field textarea:focus{border-color:#2563eb;background-color:#fff;box-shadow:0 0 0 2px rgba(37,99,235,.2);outline:none}',
    K + ':is(input,select,textarea).border:is([aria-invalid=true],.border-red-400){border-color:#ef4444}' + K + ':is(input,select,textarea).border:is([aria-invalid=true],.border-red-400):focus{box-shadow:0 0 0 2px rgba(239,68,68,.2)}',
    K + ':is(input,select,textarea).border:is([readonly],:disabled){background-color:#f1f5f9;border-color:#e2e8f0}',
    // quiet buttons
    K + ':is(a,button).border:is(.border-slate-200,.border-gray-200,.border-gray-300):is(.rounded-lg,.rounded-md):is(.bg-slate-50,.bg-white){border-color:#cbd5e1;color:#172554}' + K + ':is(a,button).border:is(.border-slate-200,.border-gray-200,.border-gray-300):is(.rounded-lg,.rounded-md):is(.bg-slate-50,.bg-white):not(:disabled):hover{background-color:#e2e8f0;border-color:#cbd5e1;color:#172554}',
    K + ':is(a,button).rounded-lg.text-xs.font-semibold[class*="min-h-"]{font-size:.9375rem;line-height:1.25rem}',
    // the kit's own dialogs, buttons, toasts and drawer
    K + ':is(.s1-dialog,.s1-toast,.s1-drawer){font-family:' + FACE + '}' + K + '.s1-dialog h2{font-size:1.0625rem;line-height:1.5rem}' + K + '.s1-dialog p{font-size:.9375rem;line-height:1.5rem}' + K + '.s1-toast{font-size:.9375rem}',
    K + '.s1-btn{font:600 .9375rem/1.25rem ' + FACE + ';padding:8px 16px;border-color:#cbd5e1;color:#172554}' + K + '.s1-btn:hover{background:#e2e8f0}',
    K + '.s1-btn-primary,' + K + '.s1-btn-danger{color:#fff;padding:9px 16px}' + K + '.s1-btn-primary{background:#1d4ed8}' + K + '.s1-btn-primary:hover{background:#1e40af;filter:none}' + K + '.s1-btn-danger:hover{background:#b91c1c}',
    K + ':is(.s1-btn,.s1-btn-primary):focus-visible{outline:2px solid #2563eb;outline-offset:2px}',
    K + ':is(.s1-ni-b,.s1-ni-m){font-size:.8125rem;line-height:1.25rem;color:#475569}' + K + '.s1-ni-t{font-size:.9375rem}' + K + ':is(.s1-badge,.s6-b,.s6-doc){font-family:' + FACE + ';font-size:.8125rem;line-height:1rem}',
    '@media (max-width:639px){' + K + '#header h1.truncate{white-space:normal}}'
  ].join('\n');
  function apply() {
    var k = on(); if (!was || root.classList.contains('k72') === k) return;
    root.classList.toggle('k72', k); window.tailwind.config = k ? theme() : was;
    if (!k || document.getElementById('k72-css')) return;
    var f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700;800&display=swap'; document.head.appendChild(f);
    var s = document.createElement('style'); s.id = 'k72-css'; s.textContent = css; document.head.appendChild(s);
  }
  apply();
  document.addEventListener('s1:mode', apply);
})();
