import fs from "node:fs/promises";
import PptxGenJS from "pptxgenjs";
import { maskSecret, type CredentialReportRow } from "./parser.js";

const HEADERS = ["Name", "URL", "Username", "Password", "Comment", "Tags"] as const;
const ROWS_PER_SLIDE = 10;

export function formatCsvReport(rows: CredentialReportRow[], redact = false): string {
  const lines = [HEADERS.map((h) => h.toLowerCase()).join(",")];
  for (const r of rows) {
    const pwd = redact ? maskSecret(r.password) : r.password;
    lines.push(
      [r.name, r.url, r.username, pwd, r.comment, r.tags]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

export function formatTxtReport(rows: CredentialReportRow[], redact = false): string {
  const displayRows = rows.map((r) => [
    r.name,
    r.url,
    r.username,
    redact ? maskSecret(r.password) : r.password,
    r.comment,
    r.tags,
  ]);
  const widths = HEADERS.map((h, i) =>
    Math.max(h.length, ...displayRows.map((row) => row[i].length)),
  );
  const pad = (cells: readonly string[]) =>
    cells.map((cell, i) => cell.padEnd(widths[i])).join("  ");
  const rule = widths.map((w) => "-".repeat(w)).join("  ");

  return [pad(HEADERS), rule, ...displayRows.map(pad)].join("\n") + "\n";
}

export async function writePptxReport(
  rows: CredentialReportRow[],
  outputPath: string,
  redact = false,
): Promise<number> {
  const PptxCtor = (PptxGenJS as unknown as { default?: new () => any }).default ??
    (PptxGenJS as unknown as new () => any);
  const pptx = new PptxCtor();
  pptx.layout = "LAYOUT_16x9";
  pptx.title = "Account Export Report";

  const chunks: CredentialReportRow[][] = [];
  for (let i = 0; i < rows.length; i += ROWS_PER_SLIDE) {
    chunks.push(rows.slice(i, i + ROWS_PER_SLIDE));
  }
  if (chunks.length === 0) {
    chunks.push([]);
  }

  chunks.forEach((chunk, slideIdx) => {
    const slide = pptx.addSlide();
    slide.background = { color: "0F172A" };
    slide.addText(
      `Account Export Report — Page ${slideIdx + 1}/${chunks.length}`,
      {
        x: 0.4,
        y: 0.25,
        w: 9.2,
        h: 0.4,
        fontSize: 16,
        bold: true,
        color: "E2E8F0",
      },
    );

    const headerRow = HEADERS.map((h) => ({
      text: h,
      options: {
        bold: true,
        color: "FFFFFF",
        fill: { color: "1E40AF" },
        fontSize: 9,
      },
    }));

    const bodyRows = chunk.map((r, rIdx) => {
      const bg = rIdx % 2 === 0 ? "1E293B" : "0F172A";
      const vals = [
        r.name,
        r.url,
        r.username,
        redact ? maskSecret(r.password) : r.password,
        r.comment,
        r.tags,
      ];
      return vals.map((val) => ({
        text: val,
        options: {
          color: "E2E8F0",
          fill: { color: bg },
          fontSize: 8,
        },
      }));
    });

    slide.addTable([headerRow, ...bodyRows], {
      x: 0.4,
      y: 0.8,
      w: 9.2,
      colW: [1.3, 2.3, 1.4, 1.4, 1.6, 1.2],
      border: { type: "solid", color: "334155", pt: 0.5 },
      autoPage: false,
      valign: "middle",
    });
  });

  const buffer = (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
  await fs.writeFile(outputPath, buffer);
  return chunks.length;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, "\"\"")}"`;
  }
  return value;
}
