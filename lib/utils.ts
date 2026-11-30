import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Slugs that would shadow real application routes or look untrustworthy.
 * The Edge redirect route never sees these paths because static routes win,
 * but reserving them keeps generated links predictable.
 */
export const RESERVED_CODES = new Set([
  "about",
  "admin",
  "analytics",
  "api",
  "auth",
  "blog",
  "dashboard",
  "docs",
  "favicon.ico",
  "forgot-password",
  "help",
  "icon",
  "link",
  "links",
  "login",
  "logout",
  "new",
  "opengraph-image",
  "pricing",
  "privacy",
  "robots.txt",
  "reset-password",
  "settings",
  "signup",
  "sitemap.xml",
  "static",
  "support",
  "terms",
  "_next",
]);

export const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;
export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Accepts `example.com`, `https://example.com` and rejects dangerous schemes
 * such as `javascript:` or `data:`. A bare domain is upgraded to https.
 */
export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return null;
    }
    if (candidate.length > 2048) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function truncateUrl(url: string, max = 64): string {
  if (url.length <= max) return url;
  return `${url.slice(0, max - 1)}…`;
}

export function truncateMiddle(url: string, max = 48): string {
  if (url.length <= max) return url;
  const half = Math.floor((max - 1) / 2);
  return `${url.slice(0, half)}…${url.slice(-half)}`;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function countryName(code: string): string {
  if (!code || code === "XX") return "Unknown";
  try {
    const display = new Intl.DisplayNames(["en"], { type: "region" });
    return display.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function countryFlag(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code) || code.toUpperCase() === "XX") {
    return "🌐";
  }
  return String.fromCodePoint(
    ...code
      .toUpperCase()
      .split("")
      .map((char) => 127397 + char.charCodeAt(0)),
  );
}

export function deviceLabel(device: string): string {
  switch (device) {
    case "mobile":
      return "Mobile";
    case "tablet":
      return "Tablet";
    case "desktop":
      return "Desktop";
    default:
      return "Unknown";
  }
}
