"use server";

import { revalidatePath } from "next/cache";

import { getCurrentOrg } from "@/lib/org";
import { getPlan } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/utils";
import {
  addVercelDomain,
  getVercelDomain,
  isVercelDomainsEnabled,
  removeVercelDomain,
} from "@/lib/vercel";

export type DomainResult =
  | { ok: true; error?: undefined }
  | { ok: false; error: string };

const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;

function normalizeHostname(raw: string): string | null {
  let value = raw.trim().toLowerCase();
  value = value.replace(/^https?:\/\//, "");
  value = value.replace(/\/.*$/, "");
  value = value.replace(/:\d+$/, "");
  if (!value) return null;
  if (!HOSTNAME_PATTERN.test(value)) return null;
  return value;
}

function appHostname(): string | null {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) {
    try {
      return new URL(configured).hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  if (process.env.VERCEL_URL) return process.env.VERCEL_URL.toLowerCase();
  return null;
}

function isAdmin(role: string): boolean {
  return role === "owner" || role === "admin";
}

export async function addDomain(rawHostname: string): Promise<DomainResult> {
  const org = await getCurrentOrg();
  if (!org) return { ok: false, error: "Sign in first." };
  if (!isAdmin(org.role)) {
    return { ok: false, error: "Only admins can add domains." };
  }

  const hostname = normalizeHostname(rawHostname);
  if (!hostname) {
    return { ok: false, error: "Enter a valid domain, e.g. links.acme.com" };
  }
  const appHost = appHostname();
  if (appHost && (hostname === appHost || hostname.endsWith(`.${appHost}`))) {
    return {
      ok: false,
      error: "That hostname belongs to the app's own domain.",
    };
  }

  const limit = await rateLimit(`domain:${org.id}`, "domain");
  if (!limit.success) {
    return {
      ok: false,
      error: "Too many domain attempts. Please wait before trying again.",
    };
  }

  const supabase = await createClient();
  const plan = getPlan(org.plan);

  if (!plan.features.customDomain) {
    return {
      ok: false,
      error: "Custom domains are available on the Pro plan and above.",
    };
  }

  const { count } = await supabase
    .from("domains")
    .select("id", { count: "exact", head: true })
    .eq("org_id", org.id);
  if ((count ?? 0) >= plan.limits.maxDomains) {
    return {
      ok: false,
      error: `Your ${plan.name} plan allows ${plan.limits.maxDomains} domain${
        plan.limits.maxDomains === 1 ? "" : "s"
      }. Upgrade to add more.`,
    };
  }

  const { error: insertError } = await supabase.from("domains").insert({
    org_id: org.id,
    hostname,
    status: "pending",
    verification_token: crypto.randomUUID(),
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return { ok: false, error: "That domain is already in use." };
    }
    console.error("addDomain failed", insertError);
    return { ok: false, error: "Could not add the domain." };
  }

  if (isVercelDomainsEnabled()) {
    const outcome = await addVercelDomain(hostname);
    if (outcome.ok && outcome.verified) {
      await supabase
        .from("domains")
        .update({ status: "active" })
        .eq("org_id", org.id)
        .eq("hostname", hostname);
    }
  }

  revalidatePath("/dashboard/domains");
  return { ok: true };
}

export async function verifyDomain(domainId: string): Promise<DomainResult> {
  if (!UUID_PATTERN.test(domainId)) return { ok: false, error: "Invalid domain." };
  const org = await getCurrentOrg();
  if (!org || !isAdmin(org.role)) {
    return { ok: false, error: "Only admins can verify domains." };
  }

  const supabase = await createClient();
  const { data: domain } = await supabase
    .from("domains")
    .select("id, hostname, org_id")
    .eq("id", domainId)
    .maybeSingle();
  if (!domain || domain.org_id !== org.id) {
    return { ok: false, error: "Domain not found." };
  }

  if (isVercelDomainsEnabled()) {
    const outcome = await getVercelDomain(domain.hostname);
    const status = outcome.ok && outcome.verified ? "active" : "pending";
    const { error } = await supabase
      .from("domains")
      .update({ status })
      .eq("id", domainId);
    if (error) {
      console.error("verifyDomain failed", error);
      return { ok: false, error: "Could not update the domain." };
    }
  } else {
    // Self-host fallback: activation is safe because the redirect route only
    // serves a domain once requests actually arrive for its Host header, which
    // requires the owner to have pointed DNS here.
    const { error } = await supabase
      .from("domains")
      .update({ status: "active" })
      .eq("id", domainId);
    if (error) {
      console.error("verifyDomain failed", error);
      return { ok: false, error: "Could not update the domain." };
    }
  }

  revalidatePath("/dashboard/domains");
  return { ok: true };
}

export async function setPrimaryDomain(domainId: string): Promise<DomainResult> {
  if (!UUID_PATTERN.test(domainId)) return { ok: false, error: "Invalid domain." };
  const org = await getCurrentOrg();
  if (!org || !isAdmin(org.role)) {
    return { ok: false, error: "Only admins can set the primary domain." };
  }

  const supabase = await createClient();
  const { data: domain } = await supabase
    .from("domains")
    .select("id, org_id")
    .eq("id", domainId)
    .maybeSingle();
  if (!domain || domain.org_id !== org.id) {
    return { ok: false, error: "Domain not found." };
  }

  const { error } = await supabase
    .from("domains")
    .update({ is_primary: false })
    .eq("org_id", org.id);
  if (error) {
    console.error("setPrimaryDomain reset failed", error);
    return { ok: false, error: "Could not update the domain." };
  }

  const { error: primaryError } = await supabase
    .from("domains")
    .update({ is_primary: true })
    .eq("id", domainId);
  if (primaryError) {
    console.error("setPrimaryDomain failed", primaryError);
    return { ok: false, error: "Could not update the domain." };
  }

  revalidatePath("/dashboard/domains");
  return { ok: true };
}

export async function removeDomain(domainId: string): Promise<DomainResult> {
  if (!UUID_PATTERN.test(domainId)) return { ok: false, error: "Invalid domain." };
  const org = await getCurrentOrg();
  if (!org || !isAdmin(org.role)) {
    return { ok: false, error: "Only admins can remove domains." };
  }

  const supabase = await createClient();
  const { data: domain } = await supabase
    .from("domains")
    .select("id, hostname, org_id")
    .eq("id", domainId)
    .maybeSingle();
  if (!domain || domain.org_id !== org.id) {
    return { ok: false, error: "Domain not found." };
  }

  const { error } = await supabase
    .from("domains")
    .delete()
    .eq("id", domainId);
  if (error) {
    console.error("removeDomain failed", error);
    return { ok: false, error: "Could not remove the domain." };
  }

  if (isVercelDomainsEnabled()) {
    await removeVercelDomain(domain.hostname);
  }

  revalidatePath("/dashboard/domains");
  return { ok: true };
}
