import { describe, expect, it } from "vitest";

import {
  CODE_PATTERN,
  RESERVED_CODES,
  UUID_PATTERN,
  normalizeUrl,
} from "@/lib/utils";

describe("normalizeUrl", () => {
  it("upgrades a bare host to https", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com/");
  });

  it("accepts http and https URLs", () => {
    expect(normalizeUrl("https://example.com/page?a=1")).toContain(
      "example.com/page",
    );
    expect(normalizeUrl("http://localhost.example.com")).toContain("http://");
  });

  it("rejects dangerous schemes and non-urls", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("data:text/html;base64,AAAA")).toBeNull();
    expect(normalizeUrl("")).toBeNull();
    expect(normalizeUrl("not a url")).toBeNull();
  });

  it("rejects hosts without a dot", () => {
    expect(normalizeUrl("https://intranet")).toBeNull();
  });
});

describe("code & uuid validation", () => {
  it("accepts well-formed aliases", () => {
    expect(CODE_PATTERN.test("my-link")).toBe(true);
    expect(CODE_PATTERN.test("Ab3_9")).toBe(true);
  });

  it("rejects too-short, too-long, or invalid aliases", () => {
    expect(CODE_PATTERN.test("ab")).toBe(false);
    expect(CODE_PATTERN.test("a".repeat(33))).toBe(false);
    expect(CODE_PATTERN.test("bad alias!")).toBe(false);
  });

  it("reserves route-shadowing slugs case-insensitively", () => {
    expect(RESERVED_CODES.has("dashboard")).toBe(true);
    expect(RESERVED_CODES.has("admin")).toBe(true);
    expect(RESERVED_CODES.has("mylink")).toBe(false);
  });

  it("validates UUID format", () => {
    expect(UUID_PATTERN.test("00000000-0000-4000-8000-000000000000")).toBe(true);
    expect(UUID_PATTERN.test("not-a-uuid")).toBe(false);
  });
});
