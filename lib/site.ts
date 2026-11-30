/**
 * Resolves the canonical origin used for metadata, sitemap, robots, and share
 * images. Prefers an explicitly configured URL, then the Vercel-provided
 * deployment URL, and finally falls back to local development.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/+$/, "");

  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;

  return "http://localhost:3000";
}
