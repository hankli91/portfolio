"""台銀牌告匯率爬蟲（Python 版）

用法：
    pip install requests
    python crawler.py              # 印出今日匯率並追加到 rates.csv
    python crawler.py USD JPY      # 只抓指定幣別
"""
import csv
import io
import math
import sys
from datetime import datetime
from pathlib import Path

import requests

RATE_URL = "https://rate.bot.com.tw/xrt/flcsv/0/day"
OUT = Path(__file__).with_name("rates.csv")
FIELDS = ["datetime", "currency", "cash_buy", "cash_sell", "spot_buy", "spot_sell"]


class RateError(Exception):
    """上游資料取得或解析失敗。訊息刻意不包含原始回應內容。"""


def _num(v):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) and f > 0 else None


def parse_rates(rows) -> dict:
    """保守驗證並解析 CSV rows；格式異常時拋出 RateError（不寫入任何東西）。"""
    if not rows or len(rows) < 2:
        raise RateError("匯率資料格式異常：沒有資料列（回應可能不是 CSV）")
    header = rows[0]
    try:
        buy_cash = header.index("現金")
        sell_cash = header.index("現金", buy_cash + 1)
    except ValueError:
        raise RateError("匯率資料格式異常：表頭找不到必要的「現金」欄位") from None
    if buy_cash + 1 >= len(header) or sell_cash + 1 >= len(header):
        raise RateError("匯率資料格式異常：欄位索引超出表頭範圍")

    need = max(buy_cash + 1, sell_cash + 1) + 1  # 資料列至少要涵蓋的欄位數
    rates = {}
    for r in rows[1:]:
        if not r or all(not c.strip() for c in r) or not r[0].strip():
            continue  # 真正的空行（或沒有幣別代碼的列）可忽略
        if len(r) < need:
            # 欄位真的不存在 ≠ 欄位存在但內容空白；前者代表上游格式異常，整批中止
            raise RateError(f"匯率資料格式異常：幣別 {r[0].strip()} 的資料列欄位不足（{len(r)} < {need}）")
        rec = {
            "cash_buy": _num(r[buy_cash]),
            "spot_buy": _num(r[buy_cash + 1]),
            "cash_sell": _num(r[sell_cash]),
            "spot_sell": _num(r[sell_cash + 1]),
        }
        # 四個價格都沒有有效數值的列不算有效幣別；個別欄位無報價維持 None
        if any(v is not None for v in rec.values()):
            rates[r[0].strip()] = rec
    if not rates:
        raise RateError("匯率資料格式異常：沒有任何含有效數值的幣別")
    return rates


def fetch_rates() -> dict:
    try:
        resp = requests.get(RATE_URL, timeout=15, headers={"User-Agent": "Mozilla/5.0"})
        resp.raise_for_status()
    except requests.exceptions.Timeout:
        raise RateError("匯率下載逾時（15 秒）") from None
    except requests.exceptions.HTTPError as e:
        status = getattr(e.response, "status_code", "?")
        raise RateError(f"匯率下載失敗：HTTP {status}") from None
    except requests.exceptions.RequestException as e:
        raise RateError(f"匯率下載失敗：{type(e).__name__}") from None
    try:
        text = resp.content.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise RateError("匯率資料無法以 UTF-8 解碼") from None
    if text.lstrip()[:15].lower().startswith(("<!doctype", "<html")):
        raise RateError("上游回傳 HTML 頁面而非 CSV（可能是防護頁），已停止，未寫入")
    try:
        rows = list(csv.reader(io.StringIO(text)))
    except csv.Error:
        raise RateError("匯率資料不是有效的 CSV") from None
    return parse_rates(rows)


def main(codes):
    rates = fetch_rates()
    codes = codes or ["USD", "JPY", "EUR", "CNY", "HKD"]
    found = [c for c in codes if rates.get(c)]
    missing = [c for c in codes if not rates.get(c)]
    if not found:
        raise RateError("匯率資料中找不到任何指定的幣別：" + ", ".join(missing))
    if missing:
        print("警告：下列幣別無有效報價或代碼有誤，已略過：" + ", ".join(missing), file=sys.stderr)
    now = datetime.now().strftime("%Y-%m-%d %H:%M")
    new_file = not OUT.exists()
    with OUT.open("a", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new_file:
            w.writeheader()
        for c in found:
            r = rates[c]
            w.writerow({"datetime": now, "currency": c, **r})
            print(f"{c}  現金 {r['cash_buy']} / {r['cash_sell']}   即期 {r['spot_buy']} / {r['spot_sell']}")
    print(f"已寫入 {OUT}")


if __name__ == "__main__":
    try:
        main([a.upper() for a in sys.argv[1:]])
    except RateError as e:
        print(f"錯誤：{e}", file=sys.stderr)
        sys.exit(1)
