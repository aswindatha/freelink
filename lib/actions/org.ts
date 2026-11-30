"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { ORG_COOKIE } from "@/lib/org";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/utils";

export type OrgActionResult = { ok: true } | { ok: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function switchOrg(orgId: string): Promise<OrgActionResult> {
  if (!UUID_PATTERN.test(orgId)) {
    return { ok: false, error: "Invalid workspace." };
  }
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const { data: isMember } = await supabase.rpc("is_org_member", {
    p_org: orgId,
  });
  if (!isMember) {
    return { ok: false, error: "You are not a member of that workspace." };
  }

  const cookieStore = await cookies();
  cookieStore.set(ORG_COOKIE, orgId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function createWorkspace(name: string): Promise<OrgActionResult> {
  const trimmed = name.trim().slice(0, 50);
  if (!trimmed) return { ok: false, error: "Give the workspace a name." };

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const limit = await rateLimit(`workspace:${user.id}`, "default");
  if (!limit.success) {
    return {
      ok: false,
      error: "You are creating workspaces too quickly. Please wait a moment.",
    };
  }

  const { data: orgId, error } = await supabase.rpc("create_organization", {
    p_name: trimmed,
  });
  if (error || !orgId) {
    console.error("createWorkspace failed", error);
    return { ok: false, error: "Could not create the workspace." };
  }

  await switchOrg(orgId);
  return { ok: true };
}

export async function renameOrg(
  orgId: string,
  name: string,
): Promise<OrgActionResult> {
  if (!UUID_PATTERN.test(orgId)) return { ok: false, error: "Invalid workspace." };
  const trimmed = name.trim().slice(0, 50);
  if (!trimmed) return { ok: false, error: "A name is required." };

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const { error } = await supabase
    .from("organizations")
    .update({ name: trimmed })
    .eq("id", orgId);
  if (error) {
    console.error("renameOrg failed", error);
    return { ok: false, error: "Could not rename the workspace." };
  }
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteOrg(orgId: string): Promise<OrgActionResult> {
  if (!UUID_PATTERN.test(orgId)) return { ok: false, error: "Invalid workspace." };

  const { supabase, user } = await requireUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const { data: org } = await supabase
    .from("organizations")
    .select("id, is_personal")
    .eq("id", orgId)
    .maybeSingle();
  if (!org) return { ok: false, error: "Workspace not found." };
  if (org.is_personal) {
    return { ok: false, error: "Your personal workspace cannot be deleted." };
  }

  const { error } = await supabase
    .from("organizations")
    .delete()
    .eq("id", orgId);
  if (error) {
    console.error("deleteOrg failed", error);
    return { ok: false, error: "Could not delete the workspace." };
  }

  const cookieStore = await cookies();
  cookieStore.delete(ORG_COOKIE);
  revalidatePath("/dashboard");
  return { ok: true };
}
