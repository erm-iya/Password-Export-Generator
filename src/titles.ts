import { fallbackSiteName, isPublicHttpOrigin } from "./parser.js";

const TITLE_RE = /<title[^>]*>([\s\S]*?)<\/title>/i;

export async function fetchSiteTitle(
  rawUrl: string,
  timeoutMs = 5000,
): Promise<string> {
  const origin = isPublicHttpOrigin(rawUrl);
  if (!origin) {
    return fallbackSiteName(rawUrl);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(origin.href, {
      signal: controller.signal,
      redirect: "manual",
      headers: {
        "User-Agent": "password-export-generator/2.0",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) {
      return fallbackSiteName(rawUrl);
    }
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("text/html")) {
      return fallbackSiteName(rawUrl);
    }
    const html = (await res.text()).slice(0, 65_536);
    const match = TITLE_RE.exec(html);
    if (!match?.[1]) {
      return fallbackSiteName(rawUrl);
    }
    const cleaned = decodeHtmlEntities(match[1]).replace(/\s+/g, " ").trim();
    return cleaned || fallbackSiteName(rawUrl);
  } catch {
    return fallbackSiteName(rawUrl);
  } finally {
    clearTimeout(timer);
  }
}

export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const limit = Math.max(1, Math.min(concurrency, items.length || 1));
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runWorker(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => runWorker()));
  return results;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, " ");
}
