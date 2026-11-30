"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { getCurrentOrg, ORG_COOKIE } from "@/lib/org";
import { getPlan } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import type { OrgRole } from "@/lib/types";
import { UUID_PATTERN } from "@/lib/utils";

export type InviteResult =
  | { ok: true; inviteUrl: string }
  | { ok: false; error: string };

export type TeamResult = { ok: true } | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function appOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "");
}

function isAdmin(role: OrgRole): boolean {
  return role === "owner" || role === "admin";
}

export async function createInvite(
  email: string,
  role: OrgRole,
): Promise<InviteResult> {
  const org = await getCurrentOrg();
  if (!org) return { ok: false, error: "Sign in first." };
  if (!isAdmin(org.role)) {
    return { ok: false, error: "Only admins can invite members." };
  }
  if (role === "owner") {
    return { ok: false, error: "The owner role cannot be invited." };
  }

  const normalized = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const plan = getPlan(org.plan);

  const [{ count: memberCount }, { count: pendingCount }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("user_id", { count: "exact", head: true })
      .eq("org_id", org.id),
    supabase
      .from("invitations")
      .select("id", { count: "exact", head: true })
      .eq("org_id", org.id)
      .eq("status", "pending"),
  ]);

  const seatsUsed = (memberCount ?? 0) + (pendingCount ?? 0);
  if (seatsUsed >= plan.limits.maxMembers) {
    return {
      ok: false,
      error: `The ${plan.name} plan allows ${plan.limits.maxMembers} member${
        plan.limits.maxMembers === 1 ? "" : "s"
      }. Upgrade to invite more people.`,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const limit = await rateLimit(`invite:${user?.id ?? org.id}`, "invite");
  if (!limit.success) {
    return {
      ok: false,
      error: "You are sending invitations too quickly. Please wait a moment.",
    };
  }

  const { data: invite, error } = await supabase
    .from("invitations")
    .insert({
      org_id: org.id,
      email: normalized,
      role,
      created_by: user?.id ?? null,
    })
    .select("token")
    .single();

  if (error || !invite) {
    console.error("createInvite failed", error);
    return { ok: false, error: "Could not create the invitation." };
  }

  revalidatePath("/dashboard/team");
  return { ok: true, inviteUrl: `${appOrigin()}/invite/${invite.token}` };
}

export async function revokeInvite(inviteId: string): Promise<TeamResult> {
  if (!UUID_PATTERN.test(inviteId)) {
    return { ok: false, error: "Invalid invitation." };
  }
  const org = await getCurrentOrg();
  if (!org || !isAdmin(org.role)) {
    return { ok: false, error: "Only admins can revoke invitations." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("invitations")
    .update({ status: "revoked" })
    .eq("id", inviteId)
    .eq("org_id", org.id);

  if (error) {
    console.error("revokeInvite failed", error);
    return { ok: false, error: "Could not revoke the invitation." };
  }
  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function changeMemberRole(
  targetUserId: string,
  role: OrgRole,
): Promise<TeamResult> {
  if (!UUID_PATTERN.test(targetUserId)) {
    return { ok: false, error: "Invalid member." };
  }
  const org = await getCurrentOrg();
  if (!org || !isAdmin(org.role)) {
    return { ok: false, error: "Only admins can change roles." };
  }
  if (role === "owner") {
    return { ok: false, error: "Ownership transfer is not supported here." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("organization_members")
    .update({ role })
    .eq("org_id", org.id)
    .eq("user_id", targetUserId);

  if (error) {
    console.error("changeMemberRole failed", error);
    return { ok: false, error: "Could not update the member's role." };
  }
  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function removeMember(targetUserId: string): Promise<TeamResult> {
  if (!UUID_PATTERN.test(targetUserId)) {
    return { ok: false, error: "Invalid member." };
  }
  const org = await getCurrentOrg();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!org || !user) return { ok: false, error: "Sign in first." };

  const isSelf = targetUserId === user.id;
  if (!isSelf && !isAdmin(org.role)) {
    return { ok: false, error: "Only admins can remove members." };
  }

  const { data: target } = await supabase
    .from("organization_members")
    .select("role")
    .eq("org_id", org.id)
    .eq("user_id", targetUserId)
    .maybeSingle();

  if (target?.role === "owner") {
    return { ok: false, error: "The workspace owner cannot be removed." };
  }

  const { error } = await supabase
    .from("organization_members")
    .delete()
    .eq("org_id", org.id)
    .eq("user_id", targetUserId);

  if (error) {
    console.error("removeMember failed", error);
    return { ok: false, error: "Could not remove the member." };
  }

  if (isSelf) {
    // Leaving: drop the cookie so getCurrentOrg falls back to the personal org.
    const cookieStore = await cookies();
    cookieStore.delete(ORG_COOKIE);
    revalidatePath("/dashboard");
  }
  revalidatePath("/dashboard/team");
  return { ok: true };
}

export async function acceptInvitation(token: string): Promise<TeamResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "Sign in to accept this invitation." };
  }

  const { data: orgId, error } = await supabase.rpc("accept_invitation", {
    p_token: token,
  });
  if (error) {
    return {
      ok: false,
      error: error.message || "Could not accept the invitation.",
    };
  }

  // Switch the caller into the org they just joined.
  if (orgId && typeof orgId === "string") {
    const cookieStore = await cookies();
    cookieStore.set(ORG_COOKIE, orgId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/team");
  return { ok: true };
}
