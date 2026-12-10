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
  const rows = Utilities.parseCsv(res.getContentText('UTF-8').replace(/^﻿/, ''));
  const rates = parseRates(rows);

  const ss = SpreadsheetApp.getActive();
  const settings = readSettings(ss);
  const wanted = settings.length ? settings.map(s => s.code) : DEFAULT_CURRENCIES;
  const now = new Date();
  const out = wanted.filter(c => rates[c]).map(c => {
    const r = rates[c];
    return [now, c, r.cashBuy, r.cashSell, r.spotBuy, r.spotSell];
  });
  if (out.length) {
    const log = ss.getSheetByName(LOG_SHEET);
    log.getRange(log.getLastRow() + 1, 1, out.length, out[0].length).setValues(out);
  }
  notify(settings, rates);
}

/** 台銀 CSV：每列 [幣別, 本行買入, 現金, 即期, 遠期…, 本行賣出, 現金, 即期, …] */
function parseRates(rows) {
  const header = rows[0];
  const buyCash = header.indexOf('現金');
  const sellCash = header.indexOf('現金', buyCash + 1);
  const map = {};
  rows.slice(1).forEach(r => {
    const code = (r[0] || '').trim();
    if (!code) return;
    const num = v => (v && Number(v) > 0 ? Number(v) : '');
    map[code] = {
      cashBuy: num(r[buyCash]), spotBuy: num(r[buyCash + 1]),
      cashSell: num(r[sellCash]), spotSell: num(r[sellCash + 1]),
    };
  });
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
