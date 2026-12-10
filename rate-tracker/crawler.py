"""台銀牌告匯率爬蟲（Python 版）

用法：
    pip install requests
    python crawler.py              # 印出今日匯率並追加到 rates.csv
    python crawler.py USD JPY      # 只抓指定幣別
"""
import csv
import io
import sys
from datetime import datetime
from pathlib import Path

import requests

RATE_URL = "https://rate.bot.com.tw/xrt/flcsv/0/day"
OUT = Path(__file__).with_name("rates.csv")
FIELDS = ["datetime", "currency", "cash_buy", "cash_sell", "spot_buy", "spot_sell"]


def fetch_rates() -> dict:
    resp = requests.get(RATE_URL, timeout=15, headers={"User-Agent": "Mozilla/5.0"})
    resp.raise_for_status()
    text = resp.content.decode("utf-8-sig")
    rows = list(csv.reader(io.StringIO(text)))
    header = rows[0]
    buy_cash = header.index("現金")
    sell_cash = header.index("現金", buy_cash + 1)

    def num(v):
        try:
            f = float(v)
            return f if f > 0 else None
        except ValueError:
            return None

    rates = {}
    for r in rows[1:]:
        if not r or not r[0].strip():
            continue
        rates[r[0].strip()] = {
            "cash_buy": num(r[buy_cash]),
            "spot_buy": num(r[buy_cash + 1]),
            "cash_sell": num(r[sell_cash]),
            "spot_sell": num(r[sell_cash + 1]),
        }
    return rates


def main(codes):
    rates = fetch_rates()
    codes = codes or ["USD", "JPY", "EUR", "CNY", "HKD"]
    now = datetime.now().strftime("%Y-%m-%d %H:%M")
    new_file = not OUT.exists()
    with OUT.open("a", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new_file:
            w.writeheader()
        for c in codes:
            r = rates.get(c)
            if not r:
                print(f"{c}: 查無資料")
                continue
            w.writerow({"datetime": now, "currency": c, **r})
            print(f"{c}  現金 {r['cash_buy']} / {r['cash_sell']}   即期 {r['spot_buy']} / {r['spot_sell']}")
    print(f"已寫入 {OUT}")


if __name__ == "__main__":
    main([a.upper() for a in sys.argv[1:]])
