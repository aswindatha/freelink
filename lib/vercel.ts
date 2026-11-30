/**
 * Thin Vercel Domains API client for programmatic custom-domain provisioning.
 *
 * Requires a Vercel Pro team (Hobby cannot attach arbitrary domains and
 * disallows commercial use). When VERCEL_ACCESS_TOKEN / VERCEL_PROJECT_ID are
 * not set, every call reports "not configured" and the app falls back to a
 * documented manual CNAME flow so self-hosters are still supported.
 */
const API = "https://api.vercel.com";

interface VercelConfig {
  token: string;
  project: string;
  team?: string;
}

function getConfig(): VercelConfig | null {
  const token = process.env.VERCEL_ACCESS_TOKEN;
  const project = process.env.VERCEL_PROJECT_ID;
  if (!token || !project) return null;
  const team = process.env.VERCEL_TEAM_ID;
  return { token, project, team: team || undefined };
}

export function isVercelDomainsEnabled(): boolean {
  return getConfig() !== null;
}

function domainUrl(hostname: string): string {
  const cfg = getConfig() as VercelConfig;
  const url = new URL(
    `${API}/v9/projects/${cfg.project}/domains/${encodeURIComponent(hostname)}`,
  );
  if (cfg.team) url.searchParams.set("teamId", cfg.team);
  return url.toString();
}

function authHeaders(): Record<string, string> {
  const cfg = getConfig() as VercelConfig;
  return {
    Authorization: `Bearer ${cfg.token}`,
    "Content-Type": "application/json",
  };
}

interface DomainOutcome {
  ok: boolean;
  verified: boolean;
  error?: string;
}

export async function addVercelDomain(
  hostname: string,
): Promise<DomainOutcome> {
  if (!isVercelDomainsEnabled()) {
    return { ok: false, verified: false, error: "not-configured" };
  }
  try {
    const res = await fetch(domainUrl(hostname), {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ gitBranch: null, redirect: null }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      verified?: boolean;
      error?: { message?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        verified: false,
        error: data?.error?.message ?? `Vercel HTTP ${res.status}`,
      };
    }
    return { ok: true, verified: Boolean(data?.verified) };
  } catch (error) {
    console.error("addVercelDomain failed", error);
    return { ok: false, verified: false, error: "Vercel request failed" };
  }
}

export async function getVercelDomain(hostname: string): Promise<DomainOutcome> {
  if (!isVercelDomainsEnabled()) {
    return { ok: false, verified: false, error: "not-configured" };
  }
  try {
    const res = await fetch(domainUrl(hostname), { headers: authHeaders() });
    const data = (await res.json().catch(() => ({}))) as {
      verified?: boolean;
      error?: { message?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        verified: false,
        error: data?.error?.message ?? `Vercel HTTP ${res.status}`,
      };
    }
    return { ok: true, verified: Boolean(data?.verified) };
  } catch (error) {
    console.error("getVercelDomain failed", error);
    return { ok: false, verified: false, error: "Vercel request failed" };
  }
}

export async function removeVercelDomain(
  hostname: string,
): Promise<DomainOutcome> {
  if (!isVercelDomainsEnabled()) {
    return { ok: false, verified: false, error: "not-configured" };
  }
  try {
    const res = await fetch(domainUrl(hostname), {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!res.ok && res.status !== 404) {
      return { ok: false, verified: false, error: `Vercel HTTP ${res.status}` };
    }
    return { ok: true, verified: false };
  } catch (error) {
    console.error("removeVercelDomain failed", error);
    return { ok: false, verified: false, error: "Vercel request failed" };
  }
}
