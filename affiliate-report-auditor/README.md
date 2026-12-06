# Affiliate Report Auditor

A local-first CSV workbench for creators who use custom Sub IDs to track affiliate links. It separates reported commission by status, flags missing amounts and tags, and leaves unfamiliar statuses unmapped instead of counting them as earnings.

## Try it

Open the hosted demo from the portfolio, or serve this folder and visit `http://localhost:8000`:

```sh
python3 -m http.server 8000
```

Choose **Try demo data**. The fictional report has 7 records: 183.15 valid, 80.00 pending, 60.00 cancelled and 18.25 unmapped. One record lacks a tag and another lacks an amount. Those omissions are called out separately.

To use a real **UTF-8, comma-separated CSV** (up to 5 MB in the browser), select the tracking tag/Sub ID, status and commission columns. Then enter the exact labels your own export uses, with commas between labels that share a bucket. There is deliberately no guessed Shopee schema or automatic status mapping. If you have an Excel file, export your relevant sheet to UTF-8 CSV first. Use anonymous tags instead of names or contact information.

## Scriptable CLI

Requires Node.js 20 or newer. No install step or packages.

```sh
node cli.mjs --demo
node cli.mjs report.csv mapping.json
npm test
```

Example **mapping.json** (replace the names and labels with those in your report):

```json
{
  "group": "Demo Sub ID",
  "status": "Demo status",
  "amount": "Demo commission TWD",
  "labels": {
    "valid": ["有效"],
    "pending": ["處理中"],
    "cancelled": ["取消"]
  }
}
```

## Data rules and limitations

- Browser mode processes the file in memory and does not transmit it or write it to browser storage. CLI mode reads local files and writes JSON to stdout. Both use the same parser and fixed-point calculation.
- Amounts are decimals in the currency used by the input; numeric cells support up to two fractional digits, negative adjustments, and properly grouped thousands. Currency symbols and invalid values are flagged, not guessed.
- Counts are **CSV records, not unique orders**. Don't combine exports with overlapping dates or sum a repeated per-order total from an item-level report. Select a commission amount appropriate to the row granularity.
- Valid, pending, cancelled and unmapped totals are separate; **none is a payout confirmation**. For payouts, rely on the platform's own settlement statements.
- The browser shows the first 200 groups while still aggregating all rows; use the CLI for all groups.

## Why this exists

Shopee Taiwan documents how to [export performance figures](https://help.shopee.tw/portal/10/article/123922) and [use Sub IDs for attribution](https://help.shopee.tw/portal/10/article/123920). This independent project brings those figures into a repeatable review workflow without asking for a Shopee login. The only bundled report is synthetic. Compatibility with a production export has not been verified.

### 台灣使用簡介

先按 **Try demo data** 看試算，再選擇本機的 UTF-8 CSV；手動對應 Sub ID、訂單狀態及佣金欄位，並輸入報表裡實際出現的狀態文字。分開看有效、待處理、取消與未分類；這不是實際入帳金額。

Created with Codex. MIT licensed.
