import { after, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { sha256Hex } from "@/lib/crypto";
import type { Database } from "@/lib/database.types";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;
const DOMAIN_CACHE_TTL_MS = 60_000;

interface ResolvedLink {
  id: string;
  destination_url: string;
  is_active: boolean;
  expires_at: string | null;
  password_hash: string | null;
}

type Lookup =
  | { kind: "found"; link: ResolvedLink }
  | { kind: "not_found" }
  | { kind: "error" };

// Isolate-local, privacy-safe: caches hostname -> {id,status} for a minute so
// custom-domain redirects do not hit the DB on every click.
const domainCache = new Map<
  string,
  { id: string; status: string; ts: number }
>();

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>Link not found · FreeLink</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    background: #fafafa; color: #18181b; padding: 24px;
  }
  @media (prefers-color-scheme: dark) {
    body { background: #09090b; color: #fafafa; }
    .card { background: #111113 !important; border-color: #27272a !important; }
    p { color: #a1a1aa !important; }
    a.secondary { color: #d4d4d8 !important; border-color: #3f3f46 !important; }
  }
  .card {
    width: 100%; max-width: 440px; background: #fff; border: 1px solid #e4e4e7;
    border-radius: 16px; padding: 40px 32px; text-align: center;
    box-shadow: 0 10px 30px rgba(0,0,0,.06);
  }
  .mark {
    width: 48px; height: 48px; margin: 0 auto 18px; border-radius: 12px;
    background: #4f46e5; display: grid; place-items: center;
  }
  h1 { font-size: 22px; margin: 0 0 8px; letter-spacing: -.01em; }
  p { color: #71717a; font-size: 14px; line-height: 1.6; margin: 0 0 24px; }
  .actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
  a {
    display: inline-block; padding: 10px 18px; border-radius: 8px;
    font-size: 14px; font-weight: 600; text-decoration: none;
    background: #4f46e5; color: #fff;
  }
  a.secondary { background: transparent; color: #3f3f46; border: 1px solid #e4e4e7; }
</style>
</head>
<body>
  <main class="card">
    <div class="mark" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    </div>
    <h1>This link doesn&rsquo;t exist</h1>
    <p>It may have been deleted, deactivated, expired, or mistyped. Short links are case-sensitive.</p>
    <div class="actions">
      <a href="/">Go to FreeLink</a>
      <a class="secondary" href="/dashboard">Open dashboard</a>
    </div>
  </main>
</body>
</html>`;

function passwordFormHtml(code: string, errorMsg?: string): string {
  const alert = errorMsg
    ? `<p class="error">${errorMsg}</p>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>Protected link · FreeLink</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:grid; place-items:center;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
    background:#fafafa; color:#18181b; padding:24px; }
  @media (prefers-color-scheme: dark){ body{background:#09090b;color:#fafafa;} .card{background:#111113!important;border-color:#27272a!important;} p{color:#a1a1aa!important;} input{background:#18181b!important;color:#fafafa!important;border-color:#27272a!important;} }
  .card { width:100%; max-width:400px; background:#fff; border:1px solid #e4e4e7; border-radius:16px; padding:36px 32px; box-shadow:0 10px 30px rgba(0,0,0,.06); }
  h1 { font-size:20px; margin:0 0 6px; }
  p { color:#71717a; font-size:14px; margin:0 0 18px; }
  .error { color:#dc2626; }
  label { display:block; font-size:13px; font-weight:600; margin-bottom:6px; }
  input { width:100%; padding:11px 12px; border:1px solid #e4e4e7; border-radius:8px; font-size:15px; margin-bottom:16px; }
  button { width:100%; padding:11px; border:0; border-radius:8px; background:#4f46e5; color:#fff; font-size:15px; font-weight:600; cursor:pointer; }
</style>
</head>
<body>
  <main class="card">
    <h1>This link is protected</h1>
    <p>Enter the password to continue to <strong>/${code}</strong>.</p>
    <form method="post" action="/${code}">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" autofocus required />
      ${alert}
      <button type="submit">Unlock</button>
    </form>
  </main>
</body>
</html>`;
}

function notFoundResponse(): NextResponse {
  return new NextResponse(NOT_FOUND_HTML, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=30, s-maxage=60",
      "x-robots-tag": "noindex",
    },
  });
}

function passwordResponse(code: string, errorMsg?: string): NextResponse {
  return new NextResponse(passwordFormHtml(code, errorMsg), {
    status: errorMsg ? 401 : 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

function detectDevice(userAgent: string): "mobile" | "tablet" | "desktop" | "unknown" {
  if (!userAgent) return "unknown";
  if (/ipad|tablet|playbook|silk|android(?!.*mobile)/i.test(userAgent)) {
    return "tablet";
  }
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(userAgent)) {
    return "mobile";
  }
  return "desktop";
}

function safeDestination(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function appHostname(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) {
    try {
      return new URL(configured).hostname.toLowerCase();
    } catch {
      // fall through
    }
  }
  if (process.env.VERCEL_URL) return process.env.VERCEL_URL.toLowerCase();
  return "";
}

async function resolveDomainId(
  supabase: SupabaseClient<Database>,
  hostname: string,
): Promise<string | null | "unknown_host"> {
  const now = Date.now();
  const hit = domainCache.get(hostname);
  if (hit && now - hit.ts < DOMAIN_CACHE_TTL_MS) {
    return hit.status === "active" || hit.status === "verified" ? hit.id : null;
  }

  const { data, error } = await supabase
    .from("domains")
    .select("id, status")
    .eq("hostname", hostname)
    .maybeSingle();

  if (error) {
    // Could not confirm the custom domain — fail safe rather than guess.
    return "unknown_host";
  }

  if (data) {
    domainCache.set(hostname, { id: data.id, status: data.status, ts: now });
    return data.status === "active" || data.status === "verified"
      ? data.id
      : null;
  }

  // Host is not the app domain and not a registered custom domain.
  return "unknown_host";
}

async function lookupLink(
  supabase: SupabaseClient<Database>,
  code: string,
  domainId: string | null,
): Promise<Lookup> {
  const baseQuery = supabase
    .from("links")
    .select("id, destination_url, is_active, expires_at, password_hash")
    .eq("code", code);
  const query =
    domainId === null
      ? baseQuery.is("domain_id", null)
      : baseQuery.eq("domain_id", domainId);

  const { data, error } = await query.maybeSingle();
  if (error) {
    console.error("Redirect lookup failed", error);
    return { kind: "error" };
  }
  if (!data || !data.is_active) return { kind: "not_found" };
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) {
    return { kind: "not_found" };
  }
  return { kind: "found", link: data as ResolvedLink };
}

function buildClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) return null;
  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

async function redirectAndLog(
  request: Request,
  supabase: NonNullable<ReturnType<typeof buildClient>>,
  link: ResolvedLink,
  destination: string,
): Promise<NextResponse> {
  const countryHeader =
    request.headers.get("x-vercel-ip-country") ??
    request.headers.get("cf-ipcountry") ??
    "";
  const country = /^[A-Za-z]{2}$/.test(countryHeader.trim())
    ? countryHeader.trim().toUpperCase()
    : "XX";
  const deviceType = detectDevice(request.headers.get("user-agent") ?? "");
  const referrer = request.headers.get("referer");
  const referrerValue = referrer ? referrer.slice(0, 255) : null;

  after(async () => {
    try {
      const { error } = await supabase.from("clicks").insert({
        link_id: link.id,
        country,
        device_type: deviceType,
        referrer: referrerValue,
      });
      if (error) console.error("Click logging failed", error);
    } catch (insertError) {
      console.error("Click logging threw", insertError);
    }
  });

  const response = NextResponse.redirect(destination, 302);
  response.headers.set("cache-control", "no-store, max-age=0, must-revalidate");
  response.headers.set("x-robots-tag", "noindex");
  return response;
}

async function resolveRequest(
  request: Request,
  code: string,
): Promise<
  | { kind: "not_found" }
  | { kind: "error" }
  | { kind: "password"; supabase: NonNullable<ReturnType<typeof buildClient>>; link: ResolvedLink }
  | { kind: "found"; supabase: NonNullable<ReturnType<typeof buildClient>>; link: ResolvedLink; destination: string }
> {
  const supabase = buildClient();
  if (!supabase) {
    console.error("Redirect engine is missing Supabase environment variables");
    return { kind: "error" };
  }

  const rawHost = request.headers.get("host") ?? "";
  const hostname = rawHost.split(":")[0].toLowerCase();
  const appHost = appHostname();

  let domainId: string | null = null;
  if (
    hostname &&
    appHost &&
    hostname !== appHost &&
    !hostname.endsWith(".vercel.app")
  ) {
    const resolved = await resolveDomainId(supabase, hostname);
    if (resolved === "unknown_host") return { kind: "not_found" };
    domainId = resolved;
  }

  const result = await lookupLink(supabase, code, domainId);
  if (result.kind !== "found") return result;

  const link = result.link;

  if (link.password_hash) {
    const cookieStore = await cookies();
    const unlocked = cookieStore.get(`fl_pw_${link.id}`)?.value;
    if (unlocked !== link.password_hash) {
      return { kind: "password", supabase, link };
    }
  }

  const destination = safeDestination(link.destination_url);
  if (!destination) return { kind: "not_found" };

  return { kind: "found", supabase, link, destination };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  if (!CODE_PATTERN.test(code)) return notFoundResponse();

  const resolved = await resolveRequest(request, code);

  if (resolved.kind === "not_found") return notFoundResponse();
  if (resolved.kind === "error") {
    return new NextResponse("Temporary error. Please try again.", {
      status: 503,
      headers: { "retry-after": "5", "cache-control": "no-store" },
    });
  }
  if (resolved.kind === "password") return passwordResponse(code);

  return redirectAndLog(request, resolved.supabase, resolved.link, resolved.destination);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  if (!CODE_PATTERN.test(code)) return notFoundResponse();

  const supabase = buildClient();
  if (!supabase) {
    return new NextResponse("Temporary error. Please try again.", {
      status: 503,
      headers: { "retry-after": "5", "cache-control": "no-store" },
    });
  }

  const rawHost = request.headers.get("host") ?? "";
  const hostname = rawHost.split(":")[0].toLowerCase();
  const appHost = appHostname();

  let domainId: string | null = null;
  if (
    hostname &&
    appHost &&
    hostname !== appHost &&
    !hostname.endsWith(".vercel.app")
  ) {
    const resolved = await resolveDomainId(supabase, hostname);
    if (resolved === "unknown_host") return notFoundResponse();
    domainId = resolved;
  }

  const result = await lookupLink(supabase, code, domainId);
  if (result.kind === "not_found") return notFoundResponse();
  if (result.kind === "error") {
    return new NextResponse("Temporary error. Please try again.", {
      status: 503,
      headers: { "retry-after": "5", "cache-control": "no-store" },
    });
  }

  const link = result.link;
  if (!link.password_hash) {
    const destination = safeDestination(link.destination_url);
    if (!destination) return notFoundResponse();
    return redirectAndLog(request, supabase, link, destination);
  }

  const contentType = request.headers.get("content-type") ?? "";
  let submitted = "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const formData = await request.formData();
    submitted = String(formData.get("password") ?? "");
  }

  const hash = await sha256Hex(submitted);
  if (hash !== link.password_hash) {
    return passwordResponse(code, "Incorrect password. Please try again.");
  }

  const destination = safeDestination(link.destination_url);
  if (!destination) return notFoundResponse();

  const response = await redirectAndLog(request, supabase, link, destination);
  response.cookies.set(`fl_pw_${link.id}`, hash, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}
