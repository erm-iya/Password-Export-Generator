#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import {
  fallbackSiteName,
  parseCredentialCsv,
  sortReportRows,
  type CredentialReportRow,
} from "./parser.js";
import { formatCsvReport, formatTxtReport, writePptxReport } from "./reporters.js";
import { fetchSiteTitle, mapWithConcurrency } from "./titles.js";

function getFlagValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

async function main(): Promise<void> {
  const inputFile = process.argv.slice(2).find((arg) => !arg.startsWith("-"));
  if (!inputFile) {
    console.error(
      "Usage: pw-export-report <input.csv> [--offline] [--redact] [--concurrency 6] [--out-dir <dir>]",
    );
    process.exit(1);
  }

  const offline = process.argv.includes("--offline");
  const redact = process.argv.includes("--redact");
  const concurrency = Math.max(1, Number(getFlagValue("--concurrency") ?? "6") || 6);
  const outDir = getFlagValue("--out-dir") ?? path.dirname(path.resolve(inputFile));

  if (!redact) {
    console.warn(
      "WARNING: Generating unencrypted files with plaintext passwords. Pass --redact for safe previews or use a password manager.",
    );
  }

  const rawCsv = await fs.readFile(inputFile, "utf8");
  const parsed = parseCredentialCsv(rawCsv);
  if (parsed.length === 0) {
    console.error("No valid credential rows found in input CSV.");
    process.exit(1);
  }

  const enriched: CredentialReportRow[] = await mapWithConcurrency(
    parsed,
    concurrency,
    async (row) => ({
      ...row,
      name: offline ? fallbackSiteName(row.url) : await fetchSiteTitle(row.url),
    }),
  );

  const sorted = sortReportRows(enriched);
  const stem = path.basename(inputFile, path.extname(inputFile));
  await fs.mkdir(outDir, { recursive: true });

  const csvPath = path.join(outDir, `${stem}_report.csv`);
  const txtPath = path.join(outDir, `${stem}_report.txt`);
  const pptxPath = path.join(outDir, `${stem}_report.pptx`);

  await fs.writeFile(csvPath, formatCsvReport(sorted, redact), "utf8");
  await fs.writeFile(txtPath, formatTxtReport(sorted, redact), "utf8");
  const slides = await writePptxReport(sorted, pptxPath, redact);

  console.log(`Processed ${sorted.length} account(s) across ${slides} slide(s):`);
  console.log(`- ${csvPath}`);
  console.log(`- ${txtPath}`);
  console.log(`- ${pptxPath}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
