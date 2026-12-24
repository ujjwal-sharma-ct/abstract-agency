/*
 * slice6-proto.js — the slice 6 prototype's shared behaviour (the money cycle), one copy per portal.
 *
 * BUILT for the agency portal — do not edit; edit the source and rebuild.
 * SOURCE: `Design/abstract admin/scripts/slice6-proto.src.js`. Each portal's `slice6-proto.js` is BUILT from it by
 * `node scripts/build-slice6-proto.mjs` (run from the abstract admin folder): the build works the money world out from the
 * priced weeks of slices 4 and 5, projects it per party, writes the party's seed at the `//#seed` line and keeps the
 * blocks fenced for the portal (`//#if abstract`, `//#if client agency`, … `//#endif`). Edit the source, never a copy.
 *
 * Load order on a page: (slice3-proto.js →) slice5-proto.js (→ slice4-proto.js) → slice6-proto.js → slice1-kit.js.
 *
 * What a copy carries (slice 4's rule, slice 6 TSD §3.3.1–§3.3.8's party column sets): the client's copy has Acme's
 * invoices, notes and adjustments at charge figures — no pay figure, margin, source, run, warning, exclusion reason,
 * self-bill or backing report; the agency's copy has TechForce's self-bills, its adjustments at pay figures and its
 * self-billed weeks — no charge figure, margin, invoice, note or run. Figures are pence (integers) in the seed and the
 * store; S6.money() prints them. The demo store (localStorage `s6-demo-v1`, one origin for the three portals) holds
 * events only — a send, a payment, a dispute, an acknowledgement, a render, a run, an adjustment — which each copy
 * applies to its own seed, reading only what its party may read (the store is one blob; the reader is the gate).
 *
 * The sample world: the Abstract copy's header describes it; this copy holds its own party's part only.
 *
 * What it gives a screen (every portal): S6.on() — slice 6 mode or the full product; S6.six() — slice 6 mode only;
 * S6.money(p, {signed}) / S6.date / S6.dateTime / S6.period; S6.ui.* — the K65 badges and flags, MoneyFigure,
 * DocumentDownload, the skeleton, empty, error and denied blocks, a pager; S6.reset().
 *   abstract: S6.invoices(f) / S6.invoice(id), S6.notes() / S6.note(id), S6.selfBills() / S6.selfBill(id),
 *             S6.backingReport(invoiceId), S6.backingRows(f), S6.runs() / S6.run(id), S6.nextRun(), S6.adjustments(tsId),
 *             S6.org(id); S6.act.send / markPaid / dispute / sendNote / sendSelfBill / markSelfBillPaid / render /
 *             runNow / moveSequence / adjust; S6.large.*
 *   client:   S6.invoices() / S6.invoice(id), S6.note(id), S6.adjustments(tsId), S6.org(); S6.act.dispute; S6.large.*
 *   agency:   S6.selfBills() / S6.selfBill(id), S6.adjustments(tsId), S6.weekMark(bookingId, weekStart), S6.org();
 *             S6.act.acknowledge; S6.large.*
 *   abstract and client: S6.tsStatus(tsId) — 'Invoiced' / 'Adjusted' for a week the runs invoiced (the S4 seam).
 */
(function () {
  'use strict';
  var PORTAL = 'agency';
  var TODAY = '2026-10-10', KEY = 's6-demo-v1';
  var SEED = {"selfBills":[{"id":"sb-7","selfBillNumber":"TFR-00007","agencyId":"techforce","agencyName":"TechForce Recruitment","periodStart":"2026-09-28","periodEnd":"2026-10-04","issueDate":"2026-10-09","dueDate":"2026-11-08","status":"Sent","netTotal":62010,"vatTreatment":"standard","vatRate":"20.00","vatTotal":12402,"grossTotal":74412,"lineCount":5,"adjustmentLineCount":1,"branchCount":1,"documentId":"doc-sb-7","documentState":"ready","sentAt":"2026-10-09T15:30:00","acknowledgedAt":null,"acknowledgedBy":null,"acknowledgedByName":null,"paidAt":null,"paidOn":null,"paymentReference":null,"eventVersion":2,"createdAt":"2026-10-09T11:05:40","updatedAt":"2026-10-09T15:30:00","adjustments":[{"adjustmentId":"adj-2","bookingReference":"BK-2210","candidateName":"Kofi Mensah","date":"2026-10-02","weekWorkedLabel":"w/e 4 Oct 2026","payDelta":-1590,"reason":"Kofi left an hour early on Friday 2 October; the site’s gate log shows 21:00.","settledOn":null}],"sections":[{"agencyOrgNodeId":"tf-leeds","agencyOrgNodeName":"Leeds branch","netTotal":63600,"lines":[{"id":"sl-ts-s5-1-2026-09-28-0","bookingId":"b2210","bookingReference":"BK-2210","candidateId":"ac-kofi","candidateName":"Kofi Mensah","clientName":"Acme Logistics","date":"2026-09-28","weekStart":"2026-09-28","jobRoleWorkedId":"jr-fd","jobRoleWorkedTitle":"Forklift Driver (Reach)","shiftId":"sh-pm","shiftName":"Afternoon","hourType":"standard","hours":800,"payRate":1590,"lineTotal":12720},{"id":"sl-ts-s5-1-2026-09-29-0","bookingId":"b2210","bookingReference":"BK-2210","candidateId":"ac-kofi","candidateName":"Kofi Mensah","clientName":"Acme Logistics","date":"2026-09-29","weekStart":"2026-09-28","jobRoleWorkedId":"jr-fd","jobRoleWorkedTitle":"Forklift Driver (Reach)","shiftId":"sh-pm","shiftName":"Afternoon","hourType":"standard","hours":800,"payRate":1590,"lineTotal":12720},{"id":"sl-ts-s5-1-2026-09-30-0","bookingId":"b2210","bookingReference":"BK-2210","candidateId":"ac-kofi","candidateName":"Kofi Mensah","clientName":"Acme Logistics","date":"2026-09-30","weekStart":"2026-09-28","jobRoleWorkedId":"jr-fd","jobRoleWorkedTitle":"Forklift Driver (Reach)","shiftId":"sh-pm","shiftName":"Afternoon","hourType":"absence","hours":800,"payRate":1590,"lineTotal":12720},{"id":"sl-ts-s5-1-2026-10-01-0","bookingId":"b2210","bookingReference":"BK-2210","candidateId":"ac-kofi","candidateName":"Kofi Mensah","clientName":"Acme Logistics","date":"2026-10-01","weekStart":"2026-09-28","jobRoleWorkedId":"jr-fd","jobRoleWorkedTitle":"Forklift Driver (Reach)","shiftId":"sh-pm","shiftName":"Afternoon","hourType":"absence","hours":800,"payRate":1590,"lineTotal":12720},{"id":"sl-ts-s5-1-2026-10-02-0","bookingId":"b2210","bookingReference":"BK-2210","candidateId":"ac-kofi","candidateName":"Kofi Mensah","clientName":"Acme Logistics","date":"2026-10-02","weekStart":"2026-09-28","jobRoleWorkedId":"jr-fd","jobRoleWorkedTitle":"Forklift Driver (Reach)","shiftId":"sh-pm","shiftName":"Afternoon","hourType":"standard","hours":800,"payRate":1590,"lineTotal":12720}]}]}],"adjustments":[{"adjustmentId":"adj-2","timesheetId":"ts-s5-1","bookingId":"b2210","date":"2026-10-02","dates":["2026-10-02"],"bookingReference":"BK-2210","candidateName":"Kofi Mensah","agencyId":"techforce","weekStart":"2026-09-28","reason":"Kofi left an hour early on Friday 2 October; the site’s gate log shows 21:00.","createdAt":"2026-10-08T15:25:00","origin":"abstract_adjustment","payDeltaTotal":-1590,"agencySelfBillId":"sb-7","days":[{"date":"2026-10-02","before":{"dayStatus":"Worked","hours":"8.00","shiftName":"Afternoon","absencePay":null,"effectiveJobRoleTitle":"Forklift Driver (Reach)"},"after":{"dayStatus":"Worked","hours":"7.00","shiftName":"Afternoon","absencePay":null,"effectiveJobRoleTitle":"Forklift Driver (Reach)"},"payDelta":-1590}]}],"weeks":[{"bookingId":"b2210","weekStart":"2026-09-28","agencySelfBillId":"sb-7","selfBillNumber":"TFR-00007"}],"org":{"prefix":"TFR","vatTreatment":"standard","paymentTermsDays":30,"agreement":{"inDate":true,"signedOn":"2026-10-08","validFrom":"2026-10-08","validTo":"2027-10-07","previousEndedOn":"2026-10-06"}}};
  var S6 = window.S6 = { PORTAL: PORTAL, TODAY: TODAY, KEY: KEY };

  // ---------- the slice mode ----------
  function raw() { var m = null; try { m = window.localStorage.getItem('s1-mode'); } catch (e) { /* blocked */ } return m; }
  S6.six = function () { return window.S1 && S1.isSlice6Mode ? S1.isSlice6Mode() : raw() === 's6' || raw() === 's7'; };
  S6.on = function () { var m = raw(); return m === 's6' || m === 's7' || m === 'off' || m == null; };   // slice 7 mode carries slice 6's parts

  // ---------- store: events over the seed ----------
  function read() { try { return JSON.parse(window.localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function write(v) { try { window.localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private window: this page only */ } }
  function push(ev) { var all = read(); ev.at = ev.at || nowIso(); all.push(ev); write(all); return ev; }
  S6.reset = function () { try { window.localStorage.removeItem(KEY); } catch (e) { /* blocked */ } };
  function nowIso() { return TODAY + 'T' + new Date().toTimeString().slice(0, 8); }
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };

  // ---------- formatting ----------
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function d(s) { return new Date(String(s).slice(0, 10) + 'T12:00:00Z'); }
  S6.esc = esc;
  S6.date = function (s) { if (!s) return '—'; var x = d(s); return x.getUTCDate() + ' ' + MN[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  S6.dayDate = function (s) { var x = d(s); return DN[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MN[x.getUTCMonth()]; };
  S6.dateTime = function (s) { if (!s) return '—'; return S6.date(s) + ', ' + String(s).slice(11, 16); };
  S6.period = function (a, b) { var x = d(a), y = d(b); return x.getUTCDate() + (x.getUTCMonth() === y.getUTCMonth() ? '' : ' ' + MN[x.getUTCMonth()]) + '–' + y.getUTCDate() + ' ' + MN[y.getUTCMonth()] + ' ' + y.getUTCFullYear(); };
  S6.weekEnding = function (ws) { var x = d(ws); x.setUTCDate(x.getUTCDate() + 6); return 'w/e ' + x.getUTCDate() + ' ' + MN[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  S6.hours = function (p) { return (p / 100).toFixed(2); };
  // MoneyFigure (K65): pence → "£1,234.56"; a negative prints "−£58.05", the minus (U+2212) before the symbol, never "£-58.05".
  // signed: a positive figure prints "+£12.00" (a delta).
  S6.money = function (p, o) {
    if (p == null) return '—';
    var neg = p < 0, a = Math.abs(p), s = (Math.floor(a / 100)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + ('0' + (a % 100)).slice(-2);
    return (neg ? '−' : (o && o.signed && p > 0 ? '+' : '')) + '£' + s;
  };
  S6.rate = function (p) { return p == null ? '—' : S6.money(p) + '/hr'; };

  // ---------- the K65 badges, flags and blocks (plain CSS, so the Tailwind CDN JIT and the agency's older config cannot drop them) ----------
  var css = [
    '.s6-b{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:9999px;font:600 12px/1.2 Inter,sans-serif;border:1px solid;white-space:nowrap}',
    '.s6-b i{font-size:10px}',
    '.s6-neutral{background:#f1f5f9;color:#334155;border-color:#e2e8f0}.s6-info{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}',
    '.s6-released{background:#faf5ff;color:#7e22ce;border-color:#e9d5ff}.s6-waiting{background:#fffbeb;color:#b45309;border-color:#fde68a}',
    '.s6-good{background:#ecfdf5;color:#047857;border-color:#a7f3d0}.s6-bad{background:#fef2f2;color:#b91c1c;border-color:#fecaca}',
    '.s6-closed{background:#f1f5f9;color:#475569;border-color:#e2e8f0}',
    '.s6-indigo{background:#eef2ff;color:#4338ca;border-color:#c7d2fe}.s6-teal{background:#f0fdfa;color:#0f766e;border-color:#99f6e4}',
    '.s6-sm{padding:2px 8px;font-size:11px}',
    '.s6-num{font-variant-numeric:tabular-nums;white-space:nowrap}.s6-neg{color:#b91c1c}',
    '.s6-skel{display:block;height:12px;border-radius:6px;background:linear-gradient(90deg,#f1f5f9,#e2e8f0,#f1f5f9);background-size:200% 100%;animation:s6sh 1.2s infinite}',
    '@keyframes s6sh{from{background-position:200% 0}to{background-position:-200% 0}}',
    '@media (prefers-reduced-motion:reduce){.s6-skel{animation:none}}',
    '.s6-doc{display:inline-flex;align-items:center;gap:8px;border-radius:8px;padding:8px 12px;font:600 12px/1 Inter,sans-serif;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;min-height:36px;cursor:pointer}',
    '.s6-doc:hover{border-color:#93c5fd;color:#1d4ed8}.s6-doc[disabled]{cursor:not-allowed;opacity:.85;color:#64748b}.s6-doc:hover[disabled]{border-color:#e2e8f0;color:#64748b}',
    '.s6-doc:focus-visible{outline:2px solid #1D4ED8;outline-offset:2px}'
  ].join('\n');
  if (typeof document !== 'undefined' && document.head && !document.getElementById('s6-css')) { var st = document.createElement('style'); st.id = 's6-css'; st.textContent = css; document.head.appendChild(st); }

  var BADGE = {
    invoice: { Generated: ['info', 'fa-file-circle-plus'], Sent: ['released', 'fa-paper-plane'], Paid: ['good', 'fa-circle-check'], Disputed: ['bad', 'fa-triangle-exclamation'], Credited: ['closed', 'fa-rotate-left'] },
    selfBill: { Generated: ['info', 'fa-file-circle-plus'], Sent: ['released', 'fa-paper-plane'], Acknowledged: ['waiting', 'fa-handshake'], Paid: ['good', 'fa-circle-check'] },
    note: { Generated: ['info', 'fa-file-circle-plus'], Sent: ['released', 'fa-paper-plane'] },
    timesheet: { Invoiced: ['closed', 'fa-file-invoice'], Adjusted: ['closed', 'fa-pen-to-square'] },
    job: { running: ['info', 'fa-spinner fa-spin'], completed: ['good', 'fa-circle-check'], failed: ['bad', 'fa-circle-xmark'] }
  };
  function badge(kind, w, sm) { var b = (BADGE[kind] || {})[w] || ['neutral', 'fa-circle']; return '<span class="s6-b s6-' + b[0] + (sm ? ' s6-sm' : '') + '"><i class="fa-solid ' + b[1] + '" aria-hidden="true"></i>' + esc(w) + '</span>'; }
  var ui = S6.ui = {};
  ui.invoiceBadge = function (s, sm) { return badge('invoice', s, sm); };            // InvoiceStatusBadge
  ui.selfBillBadge = function (s, sm) { return badge('selfBill', s, sm); };          // SelfBillStatusBadge
  ui.noteBadge = function (s, sm) { return badge('note', s, sm); };                  // NoteStatusBadge
  ui.timesheetBadge = function (s, sm) { return badge('timesheet', s, sm); };
  ui.jobBadge = function (s, sm) { return badge('job', s, sm); };
  // OverdueFlag (K65): the derived flag, an additive second pill beside the status, never replacing it.
  ui.overdueFlag = function (overdue, dueDate) { return overdue ? '<span class="s6-b s6-bad s6-sm" title="Due ' + esc(S6.date(dueDate)) + '"><i class="fa-solid fa-clock" aria-hidden="true"></i>Overdue</span>' : ''; };
  // a marker (design-tokens §5: markers are not statuses)
  ui.marker = function (w, tone, icon) { return '<span class="s6-b s6-' + (tone || 'neutral') + ' s6-sm">' + (icon ? '<i class="fa-solid ' + icon + '" aria-hidden="true"></i>' : '') + esc(w) + '</span>'; };
  ui.kind = function (k) { return ui.marker(k === 'debit' ? 'Debit note' : 'Credit note', k === 'debit' ? 'waiting' : 'info', k === 'debit' ? 'fa-plus' : 'fa-minus'); };
  // MoneyFigure (K65) as HTML: tabular, right-aligned by the cell; a negative in red only where the delta is the point (o.tone)
  ui.money = function (p, o) { o = o || {}; return '<span class="s6-num' + (o.tone && p < 0 ? ' s6-neg' : '') + '">' + S6.money(p, o) + '</span>'; };
  ui.skelRows = function (rows, cols) { var r = ''; for (var i = 0; i < rows; i++) { r += '<tr>'; for (var j = 0; j < cols; j++) r += '<td class="px-4 py-3"><span class="s6-skel" style="width:' + (40 + ((i * 7 + j * 13) % 50)) + '%"></span></td>'; r += '</tr>'; } return r; };
  ui.block = function (o) {   // empty, error and denied blocks, in the cards' own type
    var tone = o.tone === 'error' ? ['bg-red-50 border-red-100', 'text-red-600', 'fa-circle-exclamation'] : o.tone === 'denied' ? ['bg-slate-50 border-slate-200', 'text-slate-500', 'fa-lock'] : ['bg-slate-50 border-slate-200', 'text-slate-400', o.icon || 'fa-file-invoice'];
    return '<div class="flex flex-col items-center text-center gap-2 px-6 py-10"><div class="w-12 h-12 rounded-2xl border ' + tone[0] + ' flex items-center justify-center"><i class="fa-solid ' + tone[2] + ' ' + tone[1] + '" aria-hidden="true"></i></div>' +
      '<p class="text-sm font-semibold text-slate-800">' + esc(o.title) + '</p>' + (o.body ? '<p class="text-xs text-slate-500 max-w-sm" style="line-height:1.6">' + o.body + '</p>' : '') +
      (o.retry ? '<button type="button" data-s6-retry class="mt-1 inline-flex items-center gap-2 bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600 rounded-lg px-3 py-2 text-xs font-semibold min-h-[36px]"><i class="fa-solid fa-rotate-right" aria-hidden="true"></i>Try again</button>' : '') + '</div>';
  };
  // DocumentDownload (K65): { documentId, documentState, label }. rendering → disabled with a spinner and why; failed → why,
  // and on Abstract's pages Render again (o.onRender); ready → the presigned download (a toast in the prototype).
  ui.doc = function (o) {
    var id = 's6d' + Math.random().toString(36).slice(2, 8);
    if (o.state === 'rendering') return '<span class="inline-flex flex-col gap-1"><button type="button" class="s6-doc" disabled aria-describedby="' + id + '"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>Rendering…</button><span id="' + id + '" class="text-xs text-slate-500">The PDF is being prepared; it can be downloaded in a moment.</span></span>';
    if (o.state === 'failed') return '<span class="inline-flex flex-col gap-1"><button type="button" class="s6-doc" disabled aria-describedby="' + id + '"><i class="fa-solid fa-triangle-exclamation text-red-600" aria-hidden="true"></i>' + esc(o.label || 'PDF') + '</button><span id="' + id + '" class="text-xs ' + (PORTAL === 'abstract' ? 'text-red-700' : 'text-slate-500') + '">' +
      (PORTAL === 'abstract' ? 'The PDF did not render' + (o.error ? ': ' + esc(o.error) : '.') + (o.renderId ? ' <button type="button" data-s6-render="' + esc(o.renderId) + '" class="font-semibold text-blue-700 hover:underline">Render again</button>' : '') : 'The PDF is not available yet. Abstract has been told.') + '</span></span>';
    return '<button type="button" class="s6-doc" data-s6-download="' + esc(o.file || 'document.pdf') + '"><i class="fa-solid fa-file-pdf text-red-600" aria-hidden="true"></i>' + esc(o.label || 'Download PDF') + '</button>';
  };
  // the agency shell's 403 page (agency.shell.error-pages.html), drawn where a page answers 403 (TSD §3.3.11; R4-P-15)
  ui.forbidden = function () {
    return '<section class="max-w-xl mx-auto mt-6 sm:mt-12"><div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 text-center"><div class="w-16 h-16 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-5"><i class="fa-solid fa-lock text-2xl" aria-hidden="true"></i></div>' +
      '<h2 class="text-xl font-bold text-slate-900">You don\'t have access to this page</h2><p class="text-sm text-slate-600 mt-3 leading-relaxed">You don\'t have access to this page. Ask your administrator if you need it.</p>' +
      '<div class="mt-7 flex flex-col sm:flex-row gap-2 justify-center"><a href="agency.shell.dashboard.html" data-s1-home class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white min-h-[40px]" style="background: linear-gradient(135deg, #1D4ED8, #5B2E91);"><i class="fa-solid fa-house text-xs" aria-hidden="true"></i> Go to dashboard</a>' +
      '<button type="button" onclick="history.back()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 min-h-[40px]"><i class="fa-solid fa-arrow-left text-xs" aria-hidden="true"></i> Go back</button></div></div></section>';
  };
  ui.pager = function (total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size)), from = total ? (page - 1) * size + 1 : 0, to = Math.min(total, page * size), b = '';
    for (var i = 1; i <= pages && i <= 6; i++) b += '<button type="button" data-s6-page="' + i + '" class="w-7 h-7 rounded-lg border text-xs font-bold ' + (i === page ? 'border-blue-200 text-white" style="background:linear-gradient(135deg,#1D4ED8,#5B2E91)' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100') + '" aria-label="Page ' + i + '"' + (i === page ? ' aria-current="page"' : '') + '>' + i + '</button>';
    return '<div class="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap"><span class="text-xs text-slate-500">Showing ' + from + '–' + to + ' of ' + total + '</span><div class="flex items-center gap-1">' + b + (pages > 6 ? '<span class="text-xs text-slate-500 px-1">… ' + pages + '</span>' : '') + '</div></div>';
  };
  // one delegated handler for the download and render controls
  if (typeof document !== 'undefined') document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-s6-download]');
    if (t && window.S1) S1.toast('Downloading <strong>' + esc(t.getAttribute('data-s6-download')) + '</strong>. The link lasts 15 minutes.', 'success');
  });

  // ---------- a page drawn without its key (TSD §3.3.11): its item absent from the navigation, never disabled ----------
  // S6.navGate(href, off): hides the sidebar link to href while off is true (the page's denied state answers the shell's 403),
  // and hides it again after every mode change, since the kit's mode redraws the navigation (R4-P-15).
  var gated = null;
  function navLinks() { return typeof document === 'undefined' ? [] : document.querySelectorAll('#sidebar-nav a[href], aside a[href]'); }
  function hrefOf(a) { return (a.getAttribute('data-s1-orig') || a.getAttribute('href') || '').split(/[?#]/)[0]; }
  function paintGate(fresh) {
    Array.prototype.forEach.call(navLinks(), function (a) {
      var was = a.getAttribute('data-s6-gated');
      if (was != null && (fresh || hrefOf(a) !== gated)) { if (!fresh) a.style.display = was; a.removeAttribute('data-s6-gated'); }
      if (gated && hrefOf(a) === gated && a.getAttribute('data-s6-gated') == null) { a.setAttribute('data-s6-gated', a.style.display || ''); a.style.display = 'none'; }
    });
  }
  S6.navGate = function (href, off) { gated = off ? href : null; paintGate(false); };
  if (typeof document !== 'undefined') document.addEventListener('s1:mode', function () { if (gated) paintGate(true); });

  // ---------- reasons in words (K60: no requirement ID; why, in plain words) ----------
  S6.why = {
    sendNotReady: 'Send is available once the PDF has rendered.',
    disputeNotSent: 'Dispute is available once Abstract has sent the invoice.',
    disputeOpen: 'This invoice is already disputed. Abstract will contact you.',
    markPaidNotSent: 'Mark paid is available once the invoice has been sent.',
    ackNotSent: 'Acknowledge is available once Abstract has sent the self-bill.',
    ackBranch: 'Acknowledge is available to a user who covers every branch on this self-bill.',
    sbPaidNotAck: 'Mark paid is available once the agency has acknowledged the self-bill.',
    noAgreement: 'Self-bills cannot be produced until a signed agreement is on file.'
  };
  S6.EXCLUSION = { awaiting_approval: 'Awaiting approval', pricing_incomplete: 'Pricing incomplete', not_submitted: 'Not submitted' };
  S6.HOUR = { standard: 'Standard', overtime: 'Overtime', weekend: 'Weekend', bank_holiday: 'Bank holiday', absence: 'Absence' };
  S6.VAT = { standard: 'Standard rate', reverse_charge: 'Reverse charge', exempt: 'Exempt' };

  // ---------- applying the events ----------
  function applyInvoice(i, evs) {
    evs.forEach(function (e) {
      if (e.id !== i.id) return;
      if (e.type === 'invoice.sent') { i.status = 'Sent'; i.sentAt = e.at; }
      if (e.type === 'invoice.paid') { i.status = 'Paid'; i.paidAt = e.at; i.paidOn = e.paidOn; i.paymentReference = e.reference; }
      if (e.type === 'invoice.disputed') { i.status = 'Disputed'; i.dispute = { reason: e.reason, by: e.by, byName: PORTAL === 'client' && e.party === 'abstract' ? 'Abstract' : e.byName, at: e.at, party: e.party }; }
      if (e.type === 'invoice.rendered') { i.documentState = 'ready'; i.documentId = 'doc-' + i.id; }
      if (/^invoice\./.test(e.type)) { i.eventVersion++; i.updatedAt = e.at; }
    });
    i.overdue = ['Paid', 'Credited'].indexOf(i.status) < 0 && TODAY > i.dueDate;
    return i;
  }
  function applyNote(n, evs) { evs.forEach(function (e) { if (e.id !== n.id) return; if (e.type === 'note.sent') { n.status = 'Sent'; n.sentAt = e.at; } if (e.type === 'note.rendered') { n.documentState = 'ready'; n.documentId = 'doc-' + n.id; delete n.documentError; } }); return n; }
  function applySelfBill(s, evs) {
    evs.forEach(function (e) {
      if (e.id !== s.id) return;
      if (e.type === 'selfbill.sent') { s.status = 'Sent'; s.sentAt = e.at; }
      if (e.type === 'selfbill.acknowledged') { s.status = 'Acknowledged'; s.acknowledgedAt = e.at; s.acknowledgedBy = e.by; s.acknowledgedByName = e.byName; }
      if (e.type === 'selfbill.paid') { s.status = 'Paid'; s.paidAt = e.at; s.paidOn = e.paidOn; s.paymentReference = e.reference; }
    });
    return s;
  }
  function refuse(code, message, status) { var e = new Error(message); e.code = code; e.status = status || 409; throw e; }

  S6.org = function () { return SEED.org; };
  S6.selfBills = function () { var evs = read(); return SEED.selfBills.map(function (s) { return applySelfBill(clone(s), evs); }); };
  S6.selfBill = function (id) { return S6.selfBills().filter(function (s) { return s.id === id || s.selfBillNumber === id; })[0] || null; };
  S6.adjustments = function (tsId) { return clone(SEED.adjustments).filter(function (a) { return !tsId || a.timesheetId === tsId; }); };
  // the self-billed marker on an invoiced week (TSD §3.3.11 — agency booking detail and pay statement)
  S6.weekMark = function (bookingId, weekStart) { if (!S6.on()) return null; return SEED.weeks.filter(function (w) { return w.bookingId === bookingId && w.weekStart === weekStart; })[0] || null; };
  S6.act = {
    // o.branchScoped: the caller's subtree misses a section's branch (R4-D-4, ruled 2026-12-05: only a user covering every
    // section's branch acknowledges; the others are refused 403)
    acknowledge: function (id, o) {
      var s = S6.selfBill(id); if (!s) refuse('AGENCY_SELF_BILL_NOT_FOUND', 'The self-bill was not found.', 404);
      if (o && o.branchScoped) refuse('PERMISSION_DENIED', S6.why.ackBranch, 403);
      if (s.status !== 'Sent') refuse('AGENCY_SELF_BILL_STATUS_INVALID', s.status === 'Generated' ? S6.why.ackNotSent : 'This self-bill has already been acknowledged.');
      push({ type: 'selfbill.acknowledged', id: s.id, by: 'u-daniel', byName: (window.S5 && S5.ME && S5.ME.userName) || 'Daniel Wright' }); return S6.selfBill(s.id);
    }
  };

  // ---------- large datasets (the "large" state): generated, the party's fields only ----------
  S6.large = {};
  function seq(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f(i)); return o; }
  var NAMES = ['Acme Logistics'], OTHER = { num: '', unit: '', po: '' };   // a client's copy names no other client
  var ST = ['Paid', 'Paid', 'Paid', 'Sent', 'Disputed', 'Credited', 'Paid', 'Sent'];
  function wk(i) { var x = d('2026-10-04'); x.setUTCDate(x.getUTCDate() - 7 * i); return x.toISOString().slice(0, 10); }
  function back(s, n) { var x = d(s); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  S6.large.selfBills = function (n) {
    return seq(n || 36, function (i) {
      var pe = wk(i), net = 52000 + ((i * 3301) % 90000), v = Math.round(net * 0.2), issue = back(pe, 3);
      return { id: 'lsb-' + i, selfBillNumber: 'TFR-' + ('0000' + (90 - i)).slice(-5), agencyId: 'techforce', agencyName: 'TechForce Recruitment', periodStart: back(pe, -6), periodEnd: pe, issueDate: issue, dueDate: back(issue, 30),
        status: i === 0 ? 'Generated' : i === 1 ? 'Sent' : i < 4 ? 'Acknowledged' : 'Paid', netTotal: net, vatTotal: v, grossTotal: net + v, lineCount: 5 + i % 20, adjustmentLineCount: i % 6 === 2 ? 1 : 0, branchCount: 1 + i % 2, documentState: 'ready' };
    });
  };

  // the prototype states' names in the Prototype menu (the kit reads this at boot)
  window.S1_EXTRA_LABELS = Object.assign(window.S1_EXTRA_LABELS || {}, {
    rendering: 'PDF rendering', renderfailed: 'PDF render failed', notready: 'Send refused: PDF not ready (409)', send: 'Send: confirm', markpaid: 'Mark paid: confirm',
    dispute: 'Dispute: confirm', disputed: 'Already disputed', acknowledge: 'Acknowledge: confirm', notsent: 'Not sent yet', runnow: 'Run now: confirm',
    runconflict: 'Run refused: a run already running (409)', running: 'A run running', unmatched: 'Match: a self-bill missing', noagreement: 'No signed agreement on file',
    branch: 'Viewed by a branch user', credited: 'Fully credited', exportready: 'Export ready', adjust: 'Adjust… dialog', adjustprice: 'Adjust…: a manual price asked',
    adjustnochange: 'Adjust…: no change (422)', moveseq: 'Next number: move up', moveseqlow: 'Next number: lower refused (422)', nopo: 'PO reference missing',
    prior: 'With prior-period lines', nobreakdown: 'Without the breakdown grant', period: 'Period view', notfound: 'Not found (404)', viewer: 'Without the invoice key',
    nomargin: 'Without the backing keys', unit: 'A unit-scoped manager', recruiter: 'A Recruiter: no self-bill key'
  });
})();
