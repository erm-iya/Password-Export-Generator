# Password-Export-Generator v2 (TypeScript)

A fast **TypeScript / Node.js** CLI that converts exported credential CSV files (`url, username, password, comment, tags`) into sorted **CSV**, aligned **TXT**, and **paginated 16:9 dark-themed PPTX** reports (`pptxgenjs`).

> **Security Warning:** Output files are unencrypted unless `--redact` is passed. Prefer a dedicated password manager and securely delete plain-text exports once finished.

> The original Python script is preserved in [`legacy/create_account_reports.py`](legacy/create_account_reports.py).

## What Changed in v2

- Concurrent HTML `<title>` fetching with timeouts, HTML entity decoding, and **SSRF protection** (blocks non-HTTP schemes, `localhost`, private/RFC1918, and link-local IPs).
- **Paginated PPTX output** (10 rows per slide on dark slate 16:9 slides — fixes legacy single-slide overflow).
- **`--offline`** mode (skip network lookups and derive clean display names from hostnames).
- **`--redact`** mode (mask passwords for safe previews/sharing).
- **`--concurrency`** and **`--out-dir`** options.
- Strict TypeScript + Vitest test suite + GitHub Actions CI.

## Setup & Usage

```bash
npm install
npm run build

# Offline redacted preview
node dist/cli.js accounts.csv --offline --redact --out-dir ./reports

# Full report with concurrent title lookups
node dist/cli.js accounts.csv --concurrency 6
```

## Development

```bash
npm run typecheck
npm run build
npm test
```

## License

MIT
