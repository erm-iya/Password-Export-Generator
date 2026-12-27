import { parse } from "csv-parse/sync";
import net from "node:net";

export const REQUIRED_COLUMNS = [
  "url",
  "username",
  "password",
  "comment",
  "tags",
] as const;

export interface RawCredentialRow {
  url: string;
  username: string;
  password: string;
  comment: string;
  tags: string;
}

export interface CredentialReportRow extends RawCredentialRow {
  name: string;
}

export function parseCredentialCsv(content: string): RawCredentialRow[] {
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  }) as Record<string, string>[];

  if (records.length === 0) {
    return [];
  }

  const headers = Object.keys(records[0]);
  const missing = REQUIRED_COLUMNS.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    throw new Error(`Input CSV is missing required columns: ${missing.join(", ")}`);
  }

  return records
    .filter((row) => Boolean(row.url && row.url.trim()))
    .map((row) => ({
      url: row.url ?? "",
      username: row.username ?? "",
      password: row.password ?? "",
      comment: row.comment ?? "",
      tags: row.tags ?? "",
    }));
}

/** Fallback friendly display name derived from the URL hostname when HTTP fetch is disabled or fails. */
export function fallbackSiteName(rawUrl: string): string {
  try {
    const u = new URL(normalizeUrl(rawUrl));
    const host = u.hostname.replace(/^www\./i, "");
    const parts = host.split(".").filter(Boolean);
    const label = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    if (!label) return "Unknown";
    return label.charAt(0).toUpperCase() + label.slice(1);
  } catch {
    return "Unknown";
  }
}

export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Reject non-HTTP schemes, localhost, and private/link-local IPs to prevent SSRF during title lookups. */
export function isPublicHttpOrigin(rawUrl: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(normalizeUrl(rawUrl));
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    isPrivateOrReservedIp(host)
  ) {
    return null;
  }

  return new URL(parsed.origin);
}

function isPrivateOrReservedIp(host: string): boolean {
  const stripped = host.replace(/^\[|\]$/g, "");
  const version = net.isIP(stripped);
  if (version === 4) {
    const [a, b] = stripped.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  if (version === 6) {
    return stripped === "::1" || stripped === "::" || /^f[cd]/i.test(stripped) || /^fe80/i.test(stripped);
  }
  return false;
}

export function maskSecret(value: string): string {
  if (!value) return "";
  if (value.length <= 2) return "*".repeat(value.length);
  return `${value[0]}${"*".repeat(Math.min(10, value.length - 2))}${value[value.length - 1]}`;
}

export function sortReportRows(rows: CredentialReportRow[]): CredentialReportRow[] {
  return [...rows].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}
