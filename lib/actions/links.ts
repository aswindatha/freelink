"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { customAlphabet } from "nanoid";

import { sha256Hex } from "@/lib/crypto";
import { getCurrentOrg } from "@/lib/org";
import { featureEnabled, getPlan } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { CurrentOrg } from "@/lib/types";
import {
  CODE_PATTERN,
  normalizeUrl,
  RESERVED_CODES,
  UUID_PATTERN,
} from "@/lib/utils";

const ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const generateCode = customAlphabet(ALPHABET, 6);

export type CreateLinkResult =
  | { ok: true; id: string; code: string; shortUrl: string }
  | { ok: false; error: string };

export type ActionResult = { ok: true } | { ok: false; error: string };

async function getBaseUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/+$/, "");

  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    "localhost:3000";
  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");

  return `${proto}://${host}`;
}

function upgradeNeeded(feature: string): string {
  return `${feature} is available on the Pro plan and above. Upgrade to use it.`;
}

export async function createLink(input: {
  url?: string;
  alias?: string;
  domainId?: string | null;
  expiresAt?: string | null;
  password?: string | null;
}): Promise<CreateLinkResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Sign in to create and track short links." };
  }

  const org = await getCurrentOrg();
  if (!org) {
    return { ok: false, error: "Could not resolve your workspace." };
  }

  const limit = await rateLimit(`create:${user.id}`, "createLink");
  if (!limit.success) {
    return {
      ok: false,
      error: "You are creating links too quickly. Please wait a moment.",
    };
  }

  const destination = normalizeUrl(input.url ?? "");
  if (!destination) {
    return {
      ok: false,
      error: "Enter a valid URL, for example https://example.com/page.",
    };
  }

  // Plan quota on total links per org.
  const plan = getPlan(org.plan);
  const { count: linkCount } = await supabase
    .from("links")
    .select("id", { count: "exact", head: true })
    .eq("org_id", org.id);
  if ((linkCount ?? 0) >= plan.limits.maxLinks) {
    return {
      ok: false,
      error: `Your ${plan.name} plan is limited to ${plan.limits.maxLinks} links. Delete some or upgrade for more.`,
    };
  }

  const rawAlias = (input.alias ?? "").trim();
  let alias: string | null = null;
  if (rawAlias) {
    if (!CODE_PATTERN.test(rawAlias)) {
      return {
        ok: false,
        error:
          "Aliases must be 3–32 characters and use only letters, numbers, hyphens, or underscores.",
      };
    }
    if (RESERVED_CODES.has(rawAlias.toLowerCase())) {
      return { ok: false, error: "That alias is reserved. Pick another one." };
    }
    alias = rawAlias;
  }

  // Resolve + validate the target domain (custom domains are a paid feature).
  let domainId: string | null = null;
  let domainHost: string | null = null;
  if (input.domainId) {
    if (!featureEnabled(org.plan, "customDomain")) {
      return { ok: false, error: upgradeNeeded("Custom domains") };
    }
    if (!UUID_PATTERN.test(input.domainId)) {
      return { ok: false, error: "Invalid domain." };
    }
    const { data: domain } = await supabase
      .from("domains")
      .select("id, hostname, status, org_id")
      .eq("id", input.domainId)
      .maybeSingle();
    if (!domain || domain.org_id !== org.id) {
      return { ok: false, error: "You can only use your workspace's domains." };
    }
    if (domain.status !== "active" && domain.status !== "verified") {
      return { ok: false, error: "That domain is not verified yet." };
    }
    domainId = domain.id;
    domainHost = domain.hostname;
  }

  // Expiry is a paid feature.
  let expiresAt: string | null = null;
  if (input.expiresAt) {
    if (!featureEnabled(org.plan, "linkExpiry")) {
      return { ok: false, error: upgradeNeeded("Link expiry") };
    }
    const parsed = new Date(input.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      return { ok: false, error: "Invalid expiry date." };
    }
    expiresAt = parsed.toISOString();
  }

  // Password protection is a paid feature.
  let passwordHash: string | null = null;
  if (input.password && input.password.trim()) {
    if (!featureEnabled(org.plan, "passwordLinks")) {
      return { ok: false, error: upgradeNeeded("Password-protected links") };
    }
    passwordHash = await sha256Hex(input.password.trim());
  }

  // A custom alias is attempted once; generated codes get three attempts to
  // avoid a collision on the unique (domain, code) index.
  const attempts = alias ? 1 : 3;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const code = alias ?? generateCode();
    const { data, error } = await supabase
      .from("links")
      .insert({
        user_id: user.id,
        org_id: org.id,
        domain_id: domainId,
        code,
        destination_url: destination,
        expires_at: expiresAt,
        password_hash: passwordHash,
      })
      .select("id, code")
      .single();

    if (!error && data) {
      const shortUrl = domainHost
        ? `https://${domainHost}/${data.code}`
        : `${await getBaseUrl()}/${data.code}`;
      revalidatePath("/dashboard");
      return { ok: true, id: data.id, code: data.code, shortUrl };
    }

    if (error?.code === "23505") {
      if (alias) {
        return {
          ok: false,
          error: `"${alias}" is already taken on that domain. Try a different alias.`,
        };
      }
      continue;
    }

    console.error("createLink failed", error);
    return {
      ok: false,
      error: "Could not create the link. Please try again.",
    };
  }

  return {
    ok: false,
    error: "Could not generate a unique short code. Please try again.",
  };
}

async function requireMembership(): Promise<CurrentOrg | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return getCurrentOrg();
}

/**
 * Pause or resume a link. Inactive links resolve to the 404 page in the Edge
 * redirect route but keep their click history intact.
 */
export async function setLinkActive(
  linkId: string,
  isActive: boolean,
): Promise<ActionResult> {
  if (!UUID_PATTERN.test(linkId)) {
    return { ok: false, error: "Invalid link." };
  }
  const org = await requireMembership();
  if (!org) return { ok: false, error: "You need to be signed in." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("links")
    .update({ is_active: isActive })
    .eq("id", linkId)
    .eq("org_id", org.id);

  if (error) {
    console.error("setLinkActive failed", error);
    return {
      ok: false,
      error: "Could not update the link. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/links/${linkId}`);
  return { ok: true };
}

export async function deleteLink(linkId: string): Promise<ActionResult> {
  if (!UUID_PATTERN.test(linkId)) {
    return { ok: false, error: "Invalid link." };
  }
  const org = await requireMembership();
  if (!org) return { ok: false, error: "You need to be signed in." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("links")
    .delete()
    .eq("id", linkId)
    .eq("org_id", org.id);

  if (error) {
    console.error("deleteLink failed", error);
    return { ok: false, error: "Could not delete the link. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/links/${linkId}`);
  return { ok: true };
}
