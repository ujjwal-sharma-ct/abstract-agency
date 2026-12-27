/*
 * slice7-proto.js — the slice 7 prototype's shared behaviour (scheduling and corrections), one copy per portal.
 *
 * BUILT for the agency portal — do not edit; edit the source and rebuild.
 * SOURCE: `Design/abstract admin/scripts/slice7-proto.src.js`. Each portal's `slice7-proto.js` is BUILT from it by
 * `node scripts/build-slice7-proto.mjs` (run from the abstract admin folder); the fences are slice 5's and 6's.
 *
 * Load order on a page: (slice3-proto.js →) slice5-proto.js → slice6-proto.js → slice7-proto.js → slice1-kit.js.
 *
 * The sample world. Today is slice 3's Saturday 10 Oct 2026. TechForce Recruitment supplies eight more bookings beside Kofi
 * Mensah's BK-2210 (slice 5's), all invented: Acme Logistics, Northgate Foods and Pennine Distribution (Suspended). A booking-change
 * request and a role correction raised on one portal is the one the other portals answer and read. The demo store
 * (localStorage `s7-demo-v1`, one origin for the three portals) holds events only; each copy applies them to its own seed.
 *
 * What it gives a screen:
 *   S7.on()                 slice 7 mode or the full product
 *   S7.week(ws, {q,status}) the week's rows and the four counts (Timesheet.schedule, PendingBooking.schedule, AgencyWeekSummary)
 *   S7.offers(row, day)     what the day offers a caller holding every key
 *   S7.changes() / S7.corrections()   the two request lists
 *   S7.act.setDay / withdrawChange / requestCorrection / withdrawCorrection
 *   S7.large.*              the large states' generated rows
 *   client: S7.s4.*         the slice 4 seams (slice4-proto.js calls them where slice 7 is on): the agency's bookings join the
 *                           client's weeks, each day gains its un-booking, request and correction, an approved correction its role
 *   abstract: the same seams for every client; S7.conflicts(); S7.offersOn(week, day) and S7.act.* on Abstract's own bookings;
 *           S7.act.reject (on a client's behalf), S7.act.priced (a corrected day priced by hand)
 *   client: S7.preview(correction)   what approving it would charge; S7.act.answer / answerCorrection
 */
(function () {
  'use strict';
  var TODAY = '2026-10-10', KEY = 's7-demo-v1';
  var S7 = window.S7 = { TODAY: TODAY, KEY: KEY };

  // ---------- the slice mode ----------
  S7.on = function () { var m = null; try { m = window.localStorage.getItem('s1-mode'); } catch (e) { /* blocked */ } return m === 's7' || m === 'off' || m == null; };

  // ---------- dates ----------
  var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function d(s) { return new Date(String(s).slice(0, 10) + 'T12:00:00Z'); }
  function iso(x) { return x.toISOString().slice(0, 10); }
  function add(s, n) { var x = d(s); x.setUTCDate(x.getUTCDate() + n); return iso(x); }
  function monday(s) { return add(s, -((d(s).getUTCDay() + 6) % 7)); }
  S7.add = add; S7.monday = monday; S7.CURRENT = monday(TODAY);
  S7.day = function (s) { var x = d(s); return DN[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MN[x.getUTCMonth()]; };
  S7.date = function (s) { if (!s) return '—'; var x = d(s); return x.getUTCDate() + ' ' + MN[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
  S7.dateTime = function (s) { return s ? S7.date(s) + ', ' + s.slice(11, 16) : '—'; };
  S7.days = function (list) { var t = list.map(S7.day); return t.length < 2 ? t.join('') : t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1]; };
  S7.weekLabel = function (ws) {
    var a = d(ws), b = d(add(ws, 6)), th = d(add(ws, 3)), y0 = new Date(Date.UTC(th.getUTCFullYear(), 0, 1));
    var no = Math.ceil(((th - y0) / 864e5 + 1) / 7);
    return 'Week ' + no + ' · Mon ' + a.getUTCDate() + (a.getUTCMonth() === b.getUTCMonth() ? '' : ' ' + MN[a.getUTCMonth()]) + ' – Sun ' + b.getUTCDate() + ' ' + MN[b.getUTCMonth()] + ' ' + b.getUTCFullYear();
  };
  function nowIso() { return TODAY + 'T' + new Date().toTimeString().slice(0, 8); }

  // ---------- the events ----------
  function read() { try { return JSON.parse(window.localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function push(ev) { var all = read(); ev.at = nowIso(); all.push(ev); try { window.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* private window: nothing is kept */ } return ev; }
  S7.reset = function () { try { window.localStorage.removeItem(KEY); } catch (e) { /* blocked */ } };
  function refuse(code, message) { var e = new Error(message); e.code = code; throw e; }

  // ---------- the bookings (pattern: the weekdays its Shift falls on, 1 = Monday … 0 = Sunday) ----------
  var WD = [1, 2, 3, 4, 5], NT = [0, 1, 2, 3, 4];
  function bk(o) { return Object.assign({ clientId: 'acme', clientName: 'Acme Logistics', clientStatus: 'Active', agencyId: 'techforce', agencyName: 'TechForce Recruitment', pattern: WD, cancelledAt: null, cancellationReason: null }, o); }
  var KOFI = bk({ id: 'b2210', reference: 'BK-2210', candidateId: 'ac-kofi', candidateName: 'Kofi Mensah', orgNodeName: 'Leeds Hub', jobRoleTitle: 'Forklift Driver (Reach)', shiftName: 'Afternoon', startDate: '2026-09-28', endDate: '2026-11-27', status: 'Active' });
  var BOOKINGS = [KOFI,
    bk({ id: 'b2212', reference: 'BK-2212', candidateId: 'ac-grace', candidateName: 'Grace Owusu', orgNodeName: 'Nights', jobRoleTitle: 'Warehouse Operative', shiftName: 'Night', workingTimes: 'Sun to Thu, 22:00 to 06:00', startDate: '2026-09-14', endDate: '2026-11-20', status: 'Active', pattern: NT }),
    bk({ id: 'b2213', reference: 'BK-2213', candidateId: 'ac-priya', candidateName: 'Priya Sharma', orgNodeName: 'Birmingham DC', jobRoleTitle: 'Warehouse Operative', shiftName: 'Morning', workingTimes: 'Mon to Fri, 06:00 to 14:00', startDate: '2026-07-27', endDate: '2026-12-18', status: 'Extended' }),
    bk({ id: 'b2214', reference: 'BK-2214', candidateId: 'ac-callum', candidateName: 'Callum Fraser', orgNodeName: 'Leeds Hub', jobRoleTitle: 'Warehouse Operative', shiftName: 'Afternoon', workingTimes: 'Mon to Fri, 14:00 to 22:00', startDate: '2026-09-21', endDate: '2026-11-27', status: 'Active' }),
    bk({ id: 'b2215', reference: 'BK-2215', candidateId: 'ac-zoe', candidateName: 'Zoe Hartley', orgNodeName: 'Leicester DC', jobRoleTitle: 'Warehouse Operative', shiftName: 'Morning', workingTimes: 'Mon to Fri, 06:00 to 14:00', startDate: '2026-10-14', endDate: '2026-12-18', status: 'Pending Start' }),
    bk({ id: 'b2216', reference: 'BK-2216', candidateId: 'ac-owen', candidateName: 'Owen Blake', orgNodeName: 'Leicester DC', jobRoleTitle: 'Warehouse Operative', shiftName: 'Morning', workingTimes: 'Mon to Fri, 06:00 to 14:00', startDate: '2026-09-07', endDate: '2026-10-09', status: 'Completed' }),
    bk({ id: 'b2217', reference: 'BK-2217', candidateId: 'ac-dylan', candidateName: 'Dylan Shaw', clientId: 'northgate', clientName: 'Northgate Foods', orgNodeName: 'Leeds bakery', jobRoleTitle: 'Picker / Packer', shiftName: 'Lates', workingTimes: 'Mon to Fri, 14:00 to 22:00', startDate: '2026-10-08', endDate: '2026-11-20', status: 'Active' }),
    bk({ id: 'b2218', reference: 'BK-2218', candidateId: 'ac-jade', candidateName: 'Jade Foster', clientId: 'pennine', clientName: 'Pennine Distribution', clientStatus: 'Suspended', orgNodeName: 'Huddersfield depot', jobRoleTitle: 'Warehouse Operative', shiftName: 'Days', workingTimes: 'Mon to Fri, 08:00 to 16:00', startDate: '2026-09-21', endDate: '2026-11-13', status: 'Active' }),
    bk({ id: 'b2219', reference: 'BK-2219', candidateId: 'ac-marcus', candidateName: 'Marcus Reed', clientId: 'northgate', clientName: 'Northgate Foods', orgNodeName: 'Leeds bakery', jobRoleTitle: 'Warehouse Operative', shiftName: 'Lates', workingTimes: 'Mon to Fri, 14:00 to 22:00', startDate: '2026-09-21', endDate: '2026-10-02', status: 'Cancelled', cancelledAt: '2026-10-02T12:10:00', cancellationReason: 'The site closed its second line.' })
  ];
  // the agency's own pay rate per booking (agencyPayRate); no charge figure and no other rate is in this copy
  var PAY = { b2210: 1590, b2212: 1570, b2213: 1410, b2214: 1340, b2215: 1320, b2216: 1320, b2217: 1390, b2218: 1360, b2219: 1430 };
  function rawBooking(id) { return BOOKINGS.filter(function (b) { return b.id === id; })[0] || null; }
  S7.booking = rawBooking;
  // the old export and slice 4's Shift looks, by the Shift's time of day
  S7.shiftKey = function (n) { return { Morning: 'morning', Days: 'morning', Afternoon: 'afternoon', Lates: 'afternoon', Night: 'night' }[n] || 'morning'; };
  S7.shiftTimes = { Morning: '06:00–14:00', Days: '08:00–16:00', Afternoon: '14:00–22:00', Lates: '14:00–22:00', Night: '22:00–06:00' };

  // ---------- the client's entries. The current week is written out; an earlier week follows the pattern but for these days ----------
  function W(x) { return Object.assign({ st: 'Worked', h: '8.00' }, x); }
  function E(st, x) { return Object.assign({ st: st }, x); }
  var NB = E('Not Booked');
  var ENTRIES = {
    b2212: { '2026-10-05': W(), '2026-10-06': W(), '2026-10-07': W(), '2026-10-08': W(), '2026-10-09': NB },
    b2213: { '2026-10-05': E('Holiday', { pay: 'Unpaid', comment: 'Booked in September.' }), '2026-10-06': W(), '2026-10-07': W(), '2026-10-08': W({ h: '7.50' }), '2026-10-09': W() },
    b2214: { '2026-10-05': W(), '2026-10-06': E('Sick Leave', { pay: 'Paid', conf: 'Justified', comment: 'Called the site at 12:15.' }), '2026-10-07': W(), '2026-10-08': W(), '2026-10-09': NB },
    b2216: { '2026-10-05': W(), '2026-10-06': W(), '2026-10-07': W(), '2026-10-08': W(), '2026-10-09': W() },
    b2218: { '2026-10-05': W(), '2026-10-06': W(), '2026-10-07': W(), '2026-10-08': E('Sick Leave', { pay: 'Unpaid', conf: 'Requested (awaiting agency)', comment: 'No call to the depot.' }), '2026-10-09': W() }
  };
  var STATUS = { 'b2212|2026-09-28': 'Submitted', 'b2212|2026-09-21': 'Adjusted', 'b2214|2026-09-21': 'Invoiced', 'b2214|2026-09-28': 'Submitted', 'b2218|2026-09-28': 'Submitted' };
  var NO_SHEET = { 'b2217|2026-10-05': 1 };

  // ---------- the supplying party's days: one record per day set ----------
  var DAYS = {
    'b2212|2026-10-07': { state: 'Not Booked', setAt: '2026-10-06T15:20:00' },
    'b2214|2026-10-09': { state: 'Not Booked', setAt: '2026-10-08T15:10:00' },
    'b2214|2026-10-10': { state: 'Booked', setAt: '2026-10-09T09:05:00' },
    'b2215|2026-10-16': { state: 'Not Booked', setAt: '2026-10-09T10:30:00' },
    'b2213|2026-10-02': { state: 'Not Booked', setAt: '2026-10-02T07:40:00' }
  };

  // ---------- the booking-change requests ----------
  function ch(o) { return Object.assign({ reason: null, comment: null, decidedAt: null, withdrawnAt: null, withdrawnCause: null, requestedByName: 'Daniel Wright' }, o); }
  var CHANGES = [
    ch({ id: 'bc-1', bookingId: 'b2212', date: '2026-10-11', status: 'Pending client approval', requestedAt: '2026-10-08T09:20:00', reason: 'We need one night operative at another site on Sunday. We can send cover.' }),
    ch({ id: 'bc-2', bookingId: 'b2212', date: '2026-10-08', status: 'Pending client approval', requestedAt: '2026-10-06T10:05:00' }),
    ch({ id: 'bc-3', bookingId: 'b2213', date: '2026-10-10', status: 'To be discussed', requestedAt: '2026-10-07T14:12:00', decidedAt: '2026-10-08T11:30:00', reason: 'We are short at another site on Saturday.', comment: 'Saturday is our busiest day this month. Can we talk about cover first?' }),
    ch({ id: 'bc-4', bookingId: 'b2210', date: '2026-10-14', status: 'To be discussed', requestedAt: '2026-10-08T16:02:00', decidedAt: '2026-10-09T08:45:00', reason: 'We need a reach truck driver at another site.', comment: 'Could you send us another driver that day?' }),
    ch({ id: 'bc-5', bookingId: 'b2210', date: '2026-10-15', status: 'Pending client approval', requestedAt: '2026-10-09T16:40:00', reason: 'The same job runs into Thursday.' }),
    ch({ id: 'bc-6', bookingId: 'b2214', date: '2026-10-09', status: 'Approved', requestedAt: '2026-10-06T11:15:00', decidedAt: '2026-10-08T15:10:00', reason: 'We need to move one afternoon shift to another client.', comment: 'Fine, we can manage on Friday.' }),
    ch({ id: 'bc-7', bookingId: 'b2213', date: '2026-10-13', status: 'Denied', requestedAt: '2026-10-08T09:55:00', decidedAt: '2026-10-09T10:00:00', reason: 'We are short at another site on Tuesday.', comment: 'We need the full team on Tuesday.' }),
    ch({ id: 'bc-8', bookingId: 'b2210', date: '2026-10-16', status: 'Withdrawn', requestedAt: '2026-10-09T16:41:00', withdrawnAt: '2026-10-09T17:20:00', withdrawnCause: 'supplier', reason: 'The job may run into Friday.' }),
    ch({ id: 'bc-9', bookingId: 'b2216', date: '2026-10-13', status: 'Withdrawn', requestedAt: '2026-10-07T13:30:00', withdrawnAt: '2026-10-09T17:00:00', withdrawnCause: 'booking_completed' }),
    ch({ id: 'bc-10', bookingId: 'b2219', date: '2026-10-06', status: 'Withdrawn', requestedAt: '2026-10-01T09:10:00', withdrawnAt: '2026-10-02T12:10:00', withdrawnCause: 'booking_cancelled', reason: 'We have no cover for the late shift that day.' }),
    ch({ id: 'bc-11', bookingId: 'b2214', date: '2026-12-04', status: 'Withdrawn', requestedAt: '2026-09-30T15:25:00', withdrawnAt: '2026-10-05T10:40:00', withdrawnCause: 'booking_shortened' })
  ];

  // ---------- the role corrections ----------
  function cr(o) { return Object.assign({ status: 'Pending', decidedAt: null, decidedByParty: null, decisionComment: null, withdrawnAt: null, awaitingPrice: false, raisedByName: 'Daniel Wright', cutoffWeeks: 8 }, o); }
  var WO = 'Warehouse Operative', FD = 'Forklift Driver (Reach)', TL = 'Team Leader';
  var CORRECTIONS = [
    cr({ id: 'cr-1048', reference: 'CR-1048', bookingId: 'b2210', date: '2026-10-06', from: FD, to: WO, raisedAt: '2026-10-09T09:30:00', reason: 'The reach truck was off the road, so Kofi worked in goods-in for the whole shift.' }),
    cr({ id: 'cr-1047', reference: 'CR-1047', bookingId: 'b2214', date: '2026-10-07', from: WO, to: FD, raisedAt: '2026-10-08T17:05:00', reason: 'Callum drove the reach truck all shift to cover a driver who was off.' }),
    cr({ id: 'cr-1046', reference: 'CR-1046', bookingId: 'b2213', date: '2026-08-12', from: WO, to: FD, raisedAt: '2026-10-08T16:20:00', status: 'Rejected (outside cutoff)', reason: 'Priya covered a reach truck driver that morning.' }),
    cr({ id: 'cr-1045', reference: 'CR-1045', bookingId: 'b2212', date: '2026-10-06', from: WO, to: FD, raisedAt: '2026-10-07T10:15:00', status: 'Approved', decidedAt: '2026-10-08T09:40:00', decidedByParty: 'client', reason: 'Grace drove the reach truck for the night.' }),
    cr({ id: 'cr-1044', reference: 'CR-1044', bookingId: 'b2212', date: '2026-09-23', from: WO, to: TL, raisedAt: '2026-10-05T11:50:00', status: 'Approved', decidedAt: '2026-10-07T14:25:00', decidedByParty: 'client', awaitingPrice: true, reason: 'Grace led the night team while the team leader was away.' }),
    cr({ id: 'cr-1043', reference: 'CR-1043', bookingId: 'b2216', date: '2026-10-01', from: WO, to: FD, raisedAt: '2026-10-05T11:42:00', status: 'Rejected', decidedAt: '2026-10-06T08:55:00', decidedByParty: 'client', decisionComment: 'Our records show Owen in goods-in all morning.', reason: 'Owen says he drove the reach truck from 08:00.' }),
    cr({ id: 'cr-1042', reference: 'CR-1042', bookingId: 'b2219', date: '2026-09-29', from: WO, to: 'Picker / Packer', raisedAt: '2026-10-02T10:10:00', status: 'Rejected', decidedAt: '2026-10-08T12:15:00', decidedByParty: 'abstract', decisionComment: 'Northgate Foods confirmed the recorded role to us by phone.', reason: 'Marcus packed orders on the second line.' }),
    cr({ id: 'cr-1041', reference: 'CR-1041', bookingId: 'b2214', date: '2026-09-30', from: WO, to: FD, raisedAt: '2026-10-01T09:00:00', status: 'Withdrawn', withdrawnAt: '2026-10-01T13:35:00', reason: 'Callum covered a driver for part of the shift.' })
  ];
  var ROLES = { acme: [WO, FD], northgate: [WO, 'Picker / Packer'], pennine: [WO, FD] };
  S7.MANY_ROLES = ['Administrator, warehouse', 'Cleaner', 'Counterbalance driver', FD, 'Goods-in clerk', 'Hygiene operative', 'Loader', 'Order checker', 'Picker / Packer', 'Returns operative', 'Stock controller', TL];
  // ChangeRoleOption: names only, less the day's own role (no figure is ever sent)
  S7.roleOptions = function (bookingId, date) { var b = rawBooking(bookingId), own = effective(b, entry(b, date)); return ROLES[b.clientId].filter(function (r) { return r !== own; }); };

  // ---------- the records with the events applied ----------
  function dress(x) {
    var b = rawBooking(x.bookingId);
    return Object.assign({}, x, { bookingReference: b.reference, candidateId: b.candidateId, candidateName: b.candidateName, clientName: b.clientName, orgNodeName: b.orgNodeName, supplyingParty: b.agencyName, passed: x.date < TODAY
    });
  }
  S7.OPEN = ['Pending client approval', 'To be discussed'];
  S7.isOpen = function (c) { return S7.OPEN.indexOf(c.status) >= 0; };
  S7.changes = function () {
    var list = CHANGES
      .map(dress);
    read().forEach(function (e) {
      if (e.t === 'change') list.push(dress(ch({ id: e.id, bookingId: e.b, date: e.d, status: 'Pending client approval', requestedAt: e.at, reason: e.reason || null })));
      var c = list.filter(function (x) { return x.id === e.id; })[0]; if (!c) return;
      if (e.t === 'changeWithdrawn') { c.status = 'Withdrawn'; c.withdrawnAt = e.at; c.withdrawnCause = 'supplier'; }
      if (e.t === 'changeAnswered') { c.status = e.answer; c.decidedAt = e.at; c.comment = e.comment || null; }
    });
    return list.sort(function (a, b) { return S7.isOpen(b) - S7.isOpen(a) || (a.date < b.date ? -1 : 1); });
  };
  S7.corrections = function () {
    var list = CORRECTIONS
      .map(dress);
    read().forEach(function (e) {
      if (e.t === 'correction') list.push(dress(cr({ id: e.id, reference: e.ref, bookingId: e.b, date: e.d, from: e.from, to: e.to, raisedAt: e.at, reason: e.reason, status: e.status || 'Pending' })));
      var c = list.filter(function (x) { return x.id === e.id; })[0]; if (!c) return;
      if (e.t === 'correctionWithdrawn') { c.status = 'Withdrawn'; c.withdrawnAt = e.at; }
      if (e.t === 'correctionAnswered') { c.status = e.answer; c.decidedAt = e.at; c.decidedByParty = e.party; c.decisionComment = e.comment || null; c.awaitingPrice = !!e.waiting; }
    });
    list.forEach(function (c) { c.weekStart = monday(c.date); c.earliestDate = add(c.raisedAt.slice(0, 10), -7 * c.cutoffWeeks); });
    return list.sort(function (a, b) { return (b.status === 'Pending') - (a.status === 'Pending') || (a.raisedAt < b.raisedAt ? 1 : -1); });
  };
  function dayRecord(bid, date) {
    var r = DAYS[bid + '|' + date] || null;
    read().forEach(function (e) {
      if (e.t === 'day' && e.b === bid && e.d === date) r = { state: e.s, setAt: e.at };
      if (e.t === 'changeAnswered' && e.answer === 'Approved' && e.b === bid && e.d === date) r = { state: 'Not Booked', setAt: e.at };
    });
    return r ? { state: r.state, explicit: true, setAt: r.setAt } : { state: 'Booked', explicit: false, setAt: null };
  }

  // ---------- the weeks ----------
  var agencyWeeks5 = window.S5 && S5.agencyWeeks;          // slice 5's own reads, before the slice 7 overlay below
  function kofiWeek(ws) {
    var w = agencyWeeks5 ? agencyWeeks5('b2210').filter(function (x) { return x.weekStart === ws; })[0] : null; if (!w) return null;
    var adj = window.S6 && S6.on() ? S6.adjustments().filter(function (a) { return a.bookingId === 'b2210' && a.weekStart === ws; }) : [];
    var o = { status: w.status, entries: {}, payPence: w.agencyCost ? Math.round(Number(w.agencyCost) * 100) : null };
    w.days.forEach(function (y) { if (y.dayStatus) o.entries[y.date] = { st: y.dayStatus, h: y.hours, pay: y.absencePay, comment: y.absenceComment, overridden: y.overridden, conf: y.confirmationState === 'Not Requested' ? null : y.confirmationState }; });
    if (w.invoicedAt) o.status = adj.length ? 'Adjusted' : 'Invoiced';
    adj.forEach(function (a) { a.days.forEach(function (x) { if (o.entries[x.date]) o.entries[x.date].h = x.after.hours; }); o.payPence += a.payDeltaTotal; });
    return o;
  }
  function inRange(b, date) { return date >= b.startDate && date <= b.endDate; }
  // an approved correction puts the day in its new role (and leaves it waiting where that role has no rate yet)
  function entry(b, date) {
    var e = recorded(b, date); if (!e || e.st !== 'Worked') return e;
    var c = S7.corrections().filter(function (x) { return x.bookingId === b.id && x.date === date && x.status === 'Approved'; })[0];
    return c ? Object.assign({}, e, { role: c.to, waiting: c.awaitingPrice }) : e;
  }
  // a sample: a booking cancelled on Thu 1 Oct, with an absence on Fri 2 Oct still waiting for the agency's reason
  var LEFT = { b: 'b2219', d: '2026-10-02', e: E('Sick Leave', { pay: 'Unpaid', conf: 'Requested (awaiting agency)', comment: 'Rang the bakery on Thursday: unwell until Monday.' }) }, leftWas = null;
  S7.leftover = function (on) {
    var b = rawBooking(LEFT.b), k = LEFT.b + '|2026-09-28'; if (!!leftWas === !!on) return;
    if (on) { leftWas = { endDate: b.endDate, cancelledAt: b.cancelledAt }; Object.assign(b, { endDate: '2026-10-01', cancelledAt: '2026-10-01T16:10:00' }); ENTRIES[LEFT.b] = {}; ENTRIES[LEFT.b][LEFT.d] = LEFT.e; STATUS[k] = 'Submitted'; }
    else { Object.assign(b, leftWas); leftWas = null; delete ENTRIES[LEFT.b]; delete STATUS[k]; }
  };
  S7.leftover(new URLSearchParams(location.search).get('sample') === 'afterend');
  function recorded(b, date) {
    // an absence keeps its confirmation when its booking stops covering the day
    if (leftWas && b.id === LEFT.b && date === LEFT.d) { var lw = read().filter(function (e) { return e.t === 'justified' && e.b === b.id && e.d === date; })[0]; return lw ? Object.assign({}, LEFT.e, { conf: 'Justified', why: lw.reason, whyAt: lw.at }) : LEFT.e; }
    if (!inRange(b, date)) return null;
    var ws = monday(date);
    if (b.id === 'b2210') { var k = kofiWeek(ws); return k ? k.entries[date] || null : null; }
    var x = (ENTRIES[b.id] || {})[date], why = x && x.conf ? read().filter(function (e) { return e.t === 'justified' && e.b === b.id && e.d === date; })[0] : null;
    if (x) return why ? Object.assign({}, x, { conf: 'Justified', why: why.reason, whyAt: why.at }) : x;
    if (ws >= S7.CURRENT) return null;
    return b.pattern.indexOf(d(date).getUTCDay()) >= 0 ? W() : NB;
  }
  function effective(b, e) {
    return (e && e.role) || b.jobRoleTitle;
  }
  function sheet(b, ws) {
    if (ws > S7.CURRENT || NO_SHEET[b.id + '|' + ws]) return null;
    if (b.id === 'b2210') { var k = kofiWeek(ws); return k ? { status: k.status, payPence: k.payPence } : null; }
    return { status: STATUS[b.id + '|' + ws] || (ws === S7.CURRENT ? 'Draft' : 'Approved') };
  }
  S7.STATUSES = ['Draft', 'Submitted', 'Approved', 'Invoiced', 'Adjusted'];
  function row(b, ws) {
    var ts = sheet(b, ws), all = S7.changes(), crs = S7.corrections(), r = { booking: b, weekStart: ws, timesheet: ts, days: [], waitingDays: [], workedHours: 0 };
    for (var i = 0; i < 7; i++) {
      var date = add(ws, i), e = ts ? entry(b, date) : null, y = { date: date, inRange: inRange(b, date), entry: e, passedToday: date < TODAY };
      if (y.inRange) {
        y.booked = dayRecord(b.id, date);
        y.request = all.filter(function (c) { return c.bookingId === b.id && c.date === date && S7.isOpen(c); })[0] || null;
        y.correction = crs.filter(function (c) { return c.bookingId === b.id && c.date === date && c.status === 'Pending'; })[0] || null;
        if (e && e.st === 'Worked') { r.workedHours += Number(e.h); if (e.waiting) r.waitingDays.push(date); }
      }
      r.days.push(y);
    }
    if (ts && (ts.status === 'Invoiced' || ts.status === 'Adjusted')) {
      if (ts.payPence == null) ts.payPence = r.waitingDays.length ? null : r.days.reduce(function (m, y) { return m + (y.entry && (y.entry.st === 'Worked' || y.entry.pay === 'Paid') ? Math.round(PAY[b.id] * Number(y.entry.h || 8)) : 0); }, 0);
      ts.invoiced = true;
    }
    return r;
  }
  // GET /timesheets/week for an agency caller: weeks with a timesheet, then the bookings with none yet; the counts follow the filters
  S7.week = function (ws, f) {
    f = f || {}; var q = (f.q || '').trim().toLowerCase();
    var rows = BOOKINGS.filter(function (b) { return b.startDate <= add(ws, 6) && b.endDate >= ws; }).map(function (b) { return row(b, ws); });
    rows = rows.filter(function (r) { return (!q || [r.booking.candidateName, r.booking.reference, r.booking.clientName].some(function (t) { return t.toLowerCase().indexOf(q) >= 0; })) && (!f.status || !r.timesheet || r.timesheet.status === f.status); });
    rows.sort(function (a, b) { return (a.timesheet ? 0 : 1) - (b.timesheet ? 0 : 1) || (a.booking.candidateName < b.booking.candidateName ? -1 : 1); });
    return { rows: rows, summary: S7.summary(rows) };
  };
  S7.summary = function (rows) {
    var who = {}, s = { candidates: 0, hours: 0, absences: 0, requests: 0 };
    rows.forEach(function (r) { who[r.booking.candidateId || r.booking.id] = 1; s.hours += r.workedHours; r.days.forEach(function (y) { if (y.entry && y.entry.conf === 'Requested (awaiting agency)') s.absences++; if (y.request) s.requests++; }); });
    s.candidates = Object.keys(who).length; return s;
  };
  S7.rowFor = function (bookingId, ws) { return row(rawBooking(bookingId), ws); };
  // the week *View timesheets* opens: the current one where the booking covers it, else its nearest
  S7.nearestWeek = function (b) { return b.startDate > add(S7.CURRENT, 6) ? monday(b.startDate) : b.endDate < S7.CURRENT ? monday(b.endDate) : S7.CURRENT; };

  // ---------- what one day offers a caller who holds every key ----------
  S7.offers = function (r, y) {
    var o = {}, b = r.booking, live = ['Pending Start', 'Active', 'Extended'].indexOf(b.status) >= 0, e = y.entry;
    if (!y.inRange) return o;
    if (y.request) o.withdrawRequest = true;
    else if (live) {
      if (y.booked.state === 'Booked') o.unbook = y.date <= TODAY || b.status === 'Pending Start' ? 'now' : 'ask';
      if (y.booked.state === 'Not Booked' || (!y.booked.explicit && e && e.st === 'Not Booked')) o.book = true;
    }
    if (y.correction) o.withdrawCorrection = true;
    else if (e && e.st === 'Worked' && y.date < TODAY && !e.waiting) o.correct = true;
    return o;
  };

  // ---------- the writes ----------
  S7.act = {
    setDay: function (bid, date, state, reason) {
      var b = rawBooking(bid), open = S7.changes().filter(function (c) { return c.bookingId === bid && c.date === date && S7.isOpen(c); })[0];
      if (open) refuse('BOOKING_CHANGE_OPEN', 'A request to un-book ' + S7.day(date) + ' is already open.');
      if (state === 'Not Booked' && date > TODAY && b.status !== 'Pending Start') {
        if (b.clientStatus !== 'Active') refuse('BOOKING_CLIENT_NOT_ACTIVE', b.clientName + ' is not active, so nobody there can approve this. The day stays Booked');
        push({ t: 'change', id: 'bc-n' + Date.now(), b: bid, d: date, reason: reason || null }); return 'requested';
      }
      push({ t: 'day', b: bid, d: date, s: state }); return 'applied';
    },
    withdrawChange: function (id) { push({ t: 'changeWithdrawn', id: id }); },
    // outside the client's window the request is stored as refused, then answered as refused
    requestCorrection: function (bid, date, to, reason) {
      var b = rawBooking(bid), n = 1048 + read().filter(function (e) { return e.t === 'correction'; }).length + 1, ref = 'CR-' + n, late = date < add(TODAY, -56);
      push({ t: 'correction', id: 'cr-' + n, ref: ref, b: bid, d: date, from: effective(b, entry(b, date)), to: to, reason: reason, status: late ? 'Rejected (outside cutoff)' : 'Pending' });
      if (late) refuse('TIMESHEET_CHANGE_OUTSIDE_CUTOFF', 'This day is outside the client’s 8-week correction window. The request was recorded as refused');
      return ref;
    },
    withdrawCorrection: function (id) { push({ t: 'correctionWithdrawn', id: id }); }
  };
  S7.effectiveRole = function (bid, date) { var b = rawBooking(bid); return effective(b, entry(b, date)); };

  // ---------- the large states ----------
  var FIRST = ['Amara', 'Ben', 'Chloe', 'Dawid', 'Elif', 'Femi', 'Harry', 'Ines', 'Jack', 'Kasia', 'Leon', 'Mina'], LAST = ['Okoye', 'Carter', 'Price', 'Lis', 'Kaya', 'Bello', 'Moss', 'Silva', 'Reid', 'Nowak', 'Ward', 'Aziz'];
  function name(i) { return FIRST[i % 12] + ' ' + LAST[(i * 5 + Math.floor(i / 12)) % 12]; }
  S7.large = {
    rows: function (ws, n) {
      var src = S7.week(ws).rows.filter(function (r) { return r.timesheet; }), out = [];
      for (var i = 0; i < n; i++) { var s = src[i % src.length], c = JSON.parse(JSON.stringify(s)); c.booking.candidateName = name(i); c.booking.candidateId = 'large-' + i; c.booking.reference = 'BK-' + (3000 + i); c.synthetic = true; out.push(c); }
      return out;
    },
    list: function (kind, n) {
      var src = (kind === 'role-corrections' ? S7.corrections() : S7.changes()), out = [];
      for (var i = 0; i < n; i++) { var c = JSON.parse(JSON.stringify(src[i % src.length])); c.candidateName = name(i); c.bookingReference = 'BK-' + (3000 + i); c.id += '-l' + i; if (c.reference) c.reference = 'CR-' + (1900 - i); out.push(c); }
      return out;
    }
  };

  // ---------- the overlay on slice 5's agency reads: in slice 7 mode the bookings and candidates of this file join its lists ----------
  if (window.S5 && S5.agencyBookings) {
    var one5 = S5.agencyBooking, all5 = S5.agencyBookings, cands5 = S5.myCandidates, cand5 = S5.myCandidate;
    var asBooking = function (b) { return { id: b.id, reference: b.reference, candidateId: b.candidateId, candidateName: b.candidateName, jobRoleTitle: b.jobRoleTitle, clientName: b.clientName, orgNodeName: b.orgNodeName, startDate: b.startDate, endDate: b.endDate, shiftName: b.shiftName, workingTimes: b.workingTimes, status: b.status, payRate: (PAY[b.id] / 100).toFixed(2), proposalId: null, supplyingParty: b.agencyName, cancelledAt: b.cancelledAt, cancellationReason: b.cancellationReason }; };
    var extra = BOOKINGS.filter(function (b) { return b.id !== 'b2210'; });
    S5.agencyBookings = function () { var l = all5(); return S7.on() ? l.concat(extra.map(asBooking)).sort(function (a, b) { return a.startDate < b.startDate ? 1 : -1; }) : l; };
    S5.agencyBooking = function (id) { var b = one5(id); if (b || !S7.on()) return b; var x = extra.filter(function (y) { return y.id === id; })[0]; return x ? asBooking(x) : null; };
    S5.agencyWeeks = function (id) {
      if (!S7.on() || id === 'b2210') return agencyWeeks5(id);
      var b = rawBooking(id), out = []; if (!b) return agencyWeeks5(id);
      for (var ws = monday(b.startDate); ws <= S7.CURRENT && ws <= b.endDate; ws = add(ws, 7)) {
        var r = row(b, ws); if (!r.timesheet) continue;
        var o = { id: 'ts-' + id + '-' + ws, bookingId: id, weekStart: ws, status: r.timesheet.status, invoicedAt: r.timesheet.invoiced ? '2026-10-07T10:00:00' : null };
        o.days = r.days.map(function (y) {
          var e = y.entry || {}, x = { date: y.date, dayStatus: e.st || null, hours: e.h || null, shiftName: e.st === 'Worked' ? b.shiftName : null, absenceComment: e.comment || null, absencePay: e.pay || null, overridden: !!e.overridden, inRange: y.inRange, confirmationState: e.pay ? e.conf || 'Not Requested' : null, confirmation: e.conf ? { requestedAt: null, requestedByParty: null, justification: e.conf === 'Justified' ? e.why || 'Callum phoned our Leeds branch before the shift to say he was unwell.' : null, justifiedAt: e.conf === 'Justified' ? e.whyAt || '2026-10-06T16:30:00' : null } : null };
          if (r.timesheet.payPence != null && (e.st === 'Worked' || e.pay === 'Paid')) { x.agencyPayRate = (PAY[id] / 100).toFixed(2); x.agencyCost = (PAY[id] * Number(e.h || 8) / 100).toFixed(2); x.paidHours = e.h || '8.00'; }
          return x;
        });
        if (r.timesheet.payPence != null) { o.agencyCost = (r.timesheet.payPence / 100).toFixed(2); o.paidHours = o.days.reduce(function (m, x) { return m + Number(x.paidHours || 0); }, 0).toFixed(2); }
        out.push(o);
      }
      return out.reverse();
    };
    var just5 = S5.act.justify;
    S5.act.justify = function (id, date, reason, o) {
      if (!S7.on() || !extra.some(function (b) { return b.id === id; })) return just5.apply(this, arguments);
      if (!(reason || '').trim()) refuse('VALIDATION_ERROR', 'Give the reason for the absence.');
      push({ t: 'justified', b: id, d: date, reason: reason.trim() });
    };
    var it = function (s) { return { status: s, expiryDate: null, doc: null }; };
    var asCandidate = function (b, i) {
      return { id: b.candidateId, fullName: b.candidateName, agencyId: b.agencyId, complianceStatus: 'Compliant', licences: [], agencyOrgNodeId: 'tf-leeds', agencyOrgNodeName: 'Leeds branch', dateOfBirth: '199' + i + '-04-1' + i, telephone: '07700 90051' + i, email: b.candidateName.toLowerCase().replace(' ', '.') + '@example.com', address: { line1: (10 + i) + ' Example Street', line2: null, town: 'Leeds', postcode: 'LS1 1AA', country: 'GB' }, nationalInsuranceNumber: null, nextOfKin: null,
        items: { right_to_work: it('Compliant'), dbs_check: it('Not Applicable'), references: it('Compliant'), hs_training: it('Compliant') }, documents: [], createdAt: '2026-07-20T10:00:00', updatedAt: '2026-10-01T09:00:00', createdBy: 'Daniel Wright', ownerType: 'agency', ownerName: b.agencyName, jobRoleId: null, jobRoleTitle: null, availability: null, legalHold: false, anonymised: false, photo: null, unavailableFrom: null, unavailableUntil: null };
    };
    S5.myCandidates = function () { var l = cands5(); return S7.on() ? l.concat(extra.map(asCandidate)) : l; };
    S5.myCandidate = function (id) { var c = cand5(id); if (c || !S7.on()) return c; var i = extra.map(function (b) { return b.candidateId; }).indexOf(id); return i >= 0 ? asCandidate(extra[i], i) : null; };
  }


  // the prototype states' names in the Prototype menu (the kit reads this at boot)
  window.S1_EXTRA_LABELS = Object.assign(window.S1_EXTRA_LABELS || {}, {
    past: 'An invoiced week', waiting: 'A corrected day with no rate yet', future: 'A future week', nomatch: 'No bookings match', viewer: 'Without any action key', noschedule: 'Without the scheduling key', nocorrection: 'Without the correction key',
    unbook: 'Un-book: ask the client', unbooklong: 'Un-book: reason too long', unbookopen: 'Un-book refused: request open', unbookrange: 'Un-book refused: day left the booking', unbookclosed: 'Un-book refused: booking completed', unbookinactive: 'Un-book refused: client not active',
    withdrawchange: 'Withdraw request: confirm', correct: 'Role correction', correctloading: 'Role correction: loading', correctempty: 'Role correction: no other role', correctvalidation: 'Role correction: required fields', correctlong: 'Role correction: reason too long', correctcutoff: 'Role correction: outside the window', correcterased: 'Role correction: candidate erased', correctinactive: 'Role correction: client not active', correctinactivesend: 'Role correction: client stopped being active', correctpending: 'Role correction: already waiting', correctnotworked: 'Role correction: no longer Worked', correctlarge: 'Role correction: more than ten roles', withdrawcorrection: 'Withdraw correction: confirm',
    corrections: 'Role corrections', emptycorrections: 'Empty: role corrections', answered: 'Withdraw refused: already answered', drawerpending: 'Drawer: Pending client approval', drawerpassed: 'Drawer: day has passed', drawerdiscuss: 'Drawer: To be discussed', drawerapproved: 'Drawer: Approved', drawerdenied: 'Drawer: Denied', drawerwithdrawn: 'Drawer: Withdrawn', drawershortened: 'Drawer: closed, booking shortened', drawercancelled: 'Drawer: closed, booking cancelled', drawercompleted: 'Drawer: closed, booking completed',
    crpending: 'Correction drawer: Pending', crapproved: 'Correction drawer: Approved', crwaiting: 'Correction drawer: waiting for a price', crrejected: 'Correction drawer: rejected by the client', crrejectedabstract: 'Correction drawer: rejected by Abstract', crwithdrawn: 'Correction drawer: Withdrawn', crcutoff: 'Correction drawer: outside cutoff', baddates: 'Date range not valid', largecorrections: 'Large: role corrections'
  });
})();
