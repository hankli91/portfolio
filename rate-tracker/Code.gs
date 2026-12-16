/**
 * 台銀匯率自動記錄器（Google Apps Script）
 * 功能：
 *   1. 每天自動抓取臺灣銀行牌告匯率，寫入「匯率紀錄」工作表
 *   2. 依「設定」工作表的目標價，低於目標時寄 Email 通知
 * 使用方式：
 *   試算表 → 擴充功能 → Apps Script，貼上本檔，執行 setup() 一次並授權。
 */
const RATE_URL = 'https://rate.bot.com.tw/xrt/flcsv/0/day';
const LOG_SHEET = '匯率紀錄';
const SETTINGS_SHEET = '設定';
const DEFAULT_CURRENCIES = ['USD', 'JPY', 'EUR', 'CNY', 'HKD'];

/** 第一次使用：建立工作表與每日排程 */
function setup() {
  const ss = SpreadsheetApp.getActive();
  const log = ss.getSheetByName(LOG_SHEET) || ss.insertSheet(LOG_SHEET);
  if (log.getLastRow() === 0) {
    log.appendRow(['日期時間', '幣別', '現金買入', '現金賣出', '即期買入', '即期賣出']);
    log.setFrozenRows(1);
  }
  const st = ss.getSheetByName(SETTINGS_SHEET) || ss.insertSheet(SETTINGS_SHEET);
  if (st.getLastRow() === 0) {
    st.appendRow(['幣別', '目標價（即期賣出低於此值就通知）', '通知 Email']);
    DEFAULT_CURRENCIES.forEach(c => st.appendRow([c, '', '']));
  }
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'fetchRates')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('fetchRates').timeBased().everyDays(1).atHour(10).create();
  fetchRates();
}

/** 抓取匯率並寫入；由排程每天執行 */
function fetchRates() {
  const res = UrlFetchApp.fetch(RATE_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('匯率下載失敗：HTTP ' + res.getResponseCode());
  const rows = Utilities.parseCsv(res.getContentText('UTF-8').replace(/^\uFEFF/, ''));
  const rates = parseRates(rows); // 格式異常會在此拋錯，尚未寫入任何資料

  const ss = SpreadsheetApp.getActive();
  const settings = readSettings(ss);
  const wanted = settings.length ? settings.map(s => s.code) : DEFAULT_CURRENCIES;
  const missing = wanted.filter(c => !rates[c]);
  const out = [];
  const now = new Date();
  wanted.filter(c => rates[c]).forEach(c => {
    const r = rates[c];
    out.push([now, c, r.cashBuy, r.cashSell, r.spotBuy, r.spotSell]);
  });
  if (!out.length) {
    throw new Error('匯率資料中找不到任何設定的幣別：' + missing.join(', '));
  }
  if (missing.length) {
    console.warn('下列幣別無有效報價或代碼有誤，已略過：' + missing.join(', '));
  }
  const log = ss.getSheetByName(LOG_SHEET);
  if (!log) throw new Error('找不到工作表「' + LOG_SHEET + '」，請先執行 setup()');
  log.getRange(log.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
  notify(settings, rates);
}

/**
 * 台銀 CSV：每列 [幣別, 本行買入, 現金, 即期, 遠期…, 本行賣出, 現金, 即期, …]
 * 保守驗證：只擋已確定不合理的輸入（無資料列、必要欄位索引缺失或越界、沒有任何有效數值）。
 * 欄位存在但內容空白＝合法無報價（空字串）；有幣別的列欄位數不足則整批失敗。錯誤訊息不含原始回應內容。
 */
function parseRates(rows) {
  if (!Array.isArray(rows) || rows.length < 2) {
    throw new Error('匯率資料格式異常：沒有資料列（回應可能不是 CSV）');
  }
  const header = rows[0];
  if (!Array.isArray(header)) throw new Error('匯率資料格式異常：表頭無效');
  const buyCash = header.indexOf('現金');
  const sellCash = buyCash < 0 ? -1 : header.indexOf('現金', buyCash + 1);
  if (buyCash < 0 || sellCash < 0) {
    throw new Error('匯率資料格式異常：表頭找不到必要的「現金」欄位');
  }
  if (buyCash + 1 >= header.length || sellCash + 1 >= header.length) {
    throw new Error('匯率資料格式異常：欄位索引超出表頭範圍');
  }
  const num = v => {
    if (v === undefined || v === null || String(v).trim() === '') return '';
    const n = Number(v);
    return isFinite(n) && n > 0 ? n : '';
  };
  const need = Math.max(buyCash + 1, sellCash + 1) + 1; // 資料列至少要涵蓋的欄位數
  const map = {};
  rows.slice(1).forEach(r => {
    if (!Array.isArray(r)) return;
    if (r.every(c => String(c === undefined || c === null ? '' : c).trim() === '')) return; // 真正空行
    const code = String(r[0] || '').trim();
    if (!code) return;
    // 欄位真的不存在 ≠ 欄位存在但內容空白；前者代表上游格式異常，整批中止（尚未寫入／寄信）
    if (r.length < need) {
      throw new Error('匯率資料格式異常：幣別 ' + code + ' 的資料列欄位不足（' + r.length + ' < ' + need + '）');
    }
    const rec = {
      cashBuy: num(r[buyCash]), spotBuy: num(r[buyCash + 1]),
      cashSell: num(r[sellCash]), spotSell: num(r[sellCash + 1]),
    };
    // 四個價格都沒有有效數值的列不算有效幣別
    if (Object.keys(rec).some(k => rec[k] !== '')) map[code] = rec;
  });
  if (!Object.keys(map).length) {
    throw new Error('匯率資料格式異常：沒有任何含有效數值的幣別');
  }
  return map;
}

function readSettings(ss) {
  const st = ss.getSheetByName(SETTINGS_SHEET);
  if (!st || st.getLastRow() < 2) return [];
  return st.getRange(2, 1, st.getLastRow() - 1, 3).getValues()
    .filter(r => r[0])
    .map(r => ({ code: String(r[0]).trim().toUpperCase(), target: Number(r[1]) || 0, email: String(r[2]).trim() }));
}

function notify(settings, rates) {
  settings.forEach(s => {
    const r = rates[s.code];
    if (!s.target || !s.email || !r || !r.spotSell) return;
    if (r.spotSell <= s.target) {
      MailApp.sendEmail(s.email,
        `【匯率通知】${s.code} 即期賣出 ${r.spotSell}，已低於目標 ${s.target}`,
        `臺灣銀行 ${s.code} 即期賣出匯率目前為 ${r.spotSell}（目標 ${s.target}）。\n此信由 Google Sheet 自動寄出。`);
    }
  });
}
