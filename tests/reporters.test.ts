import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatCsvReport, formatTxtReport, writePptxReport } from "../src/reporters.js";
import { mapWithConcurrency } from "../src/titles.js";

const SAMPLE_ROWS = Array.from({ length: 12 }, (_, idx) => ({
  name: `Site ${idx + 1}`,
  url: `https://site${idx + 1}.example.com`,
  username: `user${idx + 1}`,
  password: `PassWord!${idx + 1}`,
  comment: idx === 0 ? "quoted, value" : "ok",
  tags: "dev",
}));

describe("reporters", () => {
  it("escapes CSV fields and supports redaction", () => {
    const csv = formatCsvReport(SAMPLE_ROWS.slice(0, 1), true);
    expect(csv).toContain("\"quoted, value\"");
    expect(csv).not.toContain("PassWord!1");
  });

  it("formats aligned TXT table", () => {
    const txt = formatTxtReport(SAMPLE_ROWS.slice(0, 2), true);
    const lines = txt.trim().split("\n");
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain("---");
  });

  it("paginates PPTX output cleanly at 10 rows per slide", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pw-report-"));
    const out = path.join(dir, "sample.pptx");
    try {
      const slideCount = await writePptxReport(SAMPLE_ROWS, out, true);
      expect(slideCount).toBe(2);
      const stat = await fs.stat(out);
      expect(stat.size).toBeGreaterThan(5_000);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it("maps items concurrently preserving order", async () => {
    const out = await mapWithConcurrency([1, 2, 3, 4], 2, async (n) => n * 10);
    expect(out).toEqual([10, 20, 30, 40]);
  });
});
