var SHEET_ID = '13-l52JYnrC7Q6e0t8P_lw2AKFBb-q4g22wySCwW3iaQ';
var LOG_SHEET = 'التسليم';
var ORDERS_SHEET = 'الطلبات';
var HEADERS = ['رقم السند','التاريخ','الوقت','المدرس','المدرسة','المرحلة','المادة','المطلوب','المستلم','الفرق','الحالة','ملاحظات'];
var TOKENS = TOKENS || {};

function doGet(e) { return handle(e); }
function doPost(e) { return handle(e); }
function handle(e) {
  var p = (e && e.parameter) || {};
  var cb = p.callback || '';
  try {
    var t = TOKENS[String(p.k || '').trim()];
    if (!t) return out({ ok: false, err: 'bad_token' }, cb);
    var action = String(p.a || 'list');
    if (action === 'list') return out({ ok: true, who: t.name, rows: listRows(t) }, cb);
    if (action === 'order') {
      if (t.role !== 'teacher') return out({ ok: false, err: 'not_teacher' }, cb);
      return addOrders(t, p, cb);
    }
    if (action !== 'deliver') return out({ ok: false, err: 'bad_action' }, cb);
    if (t.role !== 'teacher') return out({ ok: false, err: 'not_teacher' }, cb);
    var stage = clean(p.stage), subject = clean(p.subject);
    if (!stage) return out({ ok: false, err: 'no_stage' }, cb);
    var need = num(p.need), got = num(p.got);
    if (got < 0 || need < 0 || got > 100000 || need > 100000) return out({ ok: false, err: 'bad_number' }, cb);
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(8000)) return out({ ok: false, err: 'busy' }, cb);
    try {
      var ss = SpreadsheetApp.openById(SHEET_ID);
      var sh = logSheet(ss);
      var now = new Date();
      var tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'Asia/Kuwait';
      var day = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
      var hm = Utilities.formatDate(now, tz, 'HH:mm');
      var status = clean(p.status);
      if (status !== 'مستلم كامل' && status !== 'مستلم جزئي' && status !== 'لم يستلم') {
        status = got <= 0 ? 'لم يستلم' : (got === need ? 'مستلم كامل' : 'مستلم جزئي');
      }
      var note = clean(p.note);
      if (!note) note = got === need ? 'زي المطلوب' : (got < need ? 'أقل من المطلوب بـ ' + (need - got) : 'أكثر من المطلوب بـ ' + (got - need));
      var vno = nextVoucher(sh);
      sh.appendRow([vno, day, hm, t.name, t.school, stage, subject, need, got, need - got, status, note]);
      return out({ ok: true, date: Utilities.formatDate(now, tz, 'dd/MM'), time: hm, voucher: vno }, cb);
    } finally { lock.releaseLock(); }
  } catch (err) {
    return out({ ok: false, err: String(err) }, cb);
  }
}
function addOrders(t, p, cb) {
  var items;
  try { items = JSON.parse(p.items || '[]'); } catch (e) { return out({ ok: false, err: 'bad_items' }, cb); }
  if (!items || !items.length) return out({ ok: false, err: 'no_items' }, cb);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return out({ ok: false, err: 'busy' }, cb);
  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var sh = ss.getSheetByName(ORDERS_SHEET);
    if (!sh) return out({ ok: false, err: 'no_orders_sheet' }, cb);
    var tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'Asia/Kuwait';
    var now = new Date();
    var stamp = Utilities.formatDate(now, tz, 'dd/MM/yyyy HH:mm:ss');
    var added = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var stage = clean(it.stage), subject = clean(it.subject);
      var copies = num(it.copies);
      if (!stage || !(copies > 0)) continue;
      sh.appendRow([stamp, t.name, t.school, stage, subject, copies, '', '', '', '', clean(p.note)]);
      added++;
    }
    return out({ ok: true, count: added, date: Utilities.formatDate(now, tz, 'dd/MM'), time: Utilities.formatDate(now, tz, 'HH:mm') }, cb);
  } finally { lock.releaseLock(); }
}
function listRows(t) {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = logSheet(ss);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var start = Math.max(2, last - 499);
  var vals = sh.getRange(start, 1, last - start + 1, HEADERS.length).getValues();
  var rows = [];
  for (var i = 0; i < vals.length; i++) {
    var r = vals[i];
    if (t.role === 'teacher' && String(r[3]).trim() !== t.name) continue;
    rows.push({ voucher: Number(r[0]) || 0, date: String(r[1]), time: String(r[2]), who: String(r[3]), school: String(r[4]),
                stage: String(r[5]), subject: String(r[6]), need: Number(r[7]) || 0, got: Number(r[8]) || 0,
                status: String(r[10] || '') });
  }
  return rows;
}
function logSheet(ss) {
  var sh = ss.getSheetByName(LOG_SHEET);
  if (!sh) { sh = ss.insertSheet(LOG_SHEET); sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  else if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  else if (sh.getLastRow() === 1 && String(sh.getRange(1, 1).getValue()) !== HEADERS[0]) {
    
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.setFrozenRows(1);
  }
  return sh;
}
function nextVoucher(sh) {
  var last = sh.getLastRow();
  if (last < 2) return 1;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  var mx = 0;
  for (var i = 0; i < vals.length; i++) {
    var n = Number(String(vals[i][0]).replace(/[^0-9]/g, ''));
    if (n > mx && n < 1000000) mx = n;
  }
  return mx + 1;
}
function clean(v) { return String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').trim().slice(0, 120); }
function num(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, '')); return isNaN(n) ? 0 : n; }
function out(obj, cb) {
  var body = JSON.stringify(obj);
  if (cb) return ContentService.createTextOutput(cb + '(' + body + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
