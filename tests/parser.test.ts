import { describe, expect, it } from "vitest";
import {
  fallbackSiteName,
  isPublicHttpOrigin,
  maskSecret,
  parseCredentialCsv,
  sortReportRows,
} from "../src/parser.js";

describe("CSV parser and URL safety", () => {
  it("parses valid CSV rows and ignores empty URLs", () => {
    const csv = [
      "url,username,password,comment,tags",
      "https://github.com,erm,secret,dev,code",
      ",empty,skip,,",
    ].join("\n");
    const rows = parseCredentialCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].username).toBe("erm");
  });

  it("throws when required columns are missing", () => {
    expect(() => parseCredentialCsv("url,username\nhttps://a.com,u")).toThrow(/missing required columns/i);
  });

  it("blocks localhost, private IPs, and non-HTTP schemes", () => {
    expect(isPublicHttpOrigin("http://localhost:3000")).toBeNull();
    expect(isPublicHttpOrigin("http://127.0.0.1/admin")).toBeNull();
    expect(isPublicHttpOrigin("http://192.168.1.1")).toBeNull();
    expect(isPublicHttpOrigin("http://169.254.169.254/latest")).toBeNull();
    expect(isPublicHttpOrigin("file:///etc/passwd")).toBeNull();
    expect(isPublicHttpOrigin("https://github.com/erm-iya")?.href).toBe("https://github.com/");
  });

  it("derives readable site names and sorts case-insensitively", () => {
    expect(fallbackSiteName("https://www.github.com/login")).toBe("Github");
    expect(fallbackSiteName("not-a-valid host")).toBe("Unknown");

    const sorted = sortReportRows([
      { name: "zeta", url: "z", username: "", password: "", comment: "", tags: "" },
      { name: "Alpha", url: "a", username: "", password: "", comment: "", tags: "" },
    ]);
    expect(sorted.map((r) => r.name)).toEqual(["Alpha", "zeta"]);
  });

  it("redacts secrets cleanly", () => {
    expect(maskSecret("supersecret")).toBe("s*********t");
    expect(maskSecret("ab")).toBe("**");
    expect(maskSecret("")).toBe("");
  });
});
