import { cookies } from "next/headers";

import { createClient } from "@/lib/supabase/server";
import type { CurrentOrg, OrgRole } from "@/lib/types";
import { UUID_PATTERN } from "@/lib/utils";

export const ORG_COOKIE = "fl_org";

/**
 * Resolves the organization the current request operates on. Honours the
 * `fl_org` cookie when the caller is still a member of that org, otherwise
 * falls back to (and lazily creates) their personal org so single users never
 * encounter a setup step.
 */
export async function getCurrentOrg(): Promise<CurrentOrg | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const cookieStore = await cookies();
  const requested = cookieStore.get(ORG_COOKIE)?.value ?? null;

  let orgId: string | null =
    requested && UUID_PATTERN.test(requested) ? requested : null;

  if (orgId) {
    const { data: isMember } = await supabase.rpc("is_org_member", {
      p_org: orgId,
    });
    if (!isMember) orgId = null;
  }

  if (!orgId) {
    const { data } = await supabase.rpc("ensure_personal_org");
    orgId = (data as string | null) ?? null;
  }

  if (!orgId) return null;

  const [orgResult, roleResult] = await Promise.all([
    supabase
      .from("organizations")
      .select("id, name, plan")
      .eq("id", orgId)
      .maybeSingle(),
    supabase.rpc("org_role", { p_org: orgId }),
  ]);

  if (!orgResult.data) return null;

  return {
    id: orgResult.data.id,
    name: orgResult.data.name,
    plan: orgResult.data.plan ?? "free",
    role: ((roleResult.data as string | null) ?? "member") as OrgRole,
  };
}

/** Every org the caller belongs to, for the org switcher. */
export async function listUserOrgs() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("id, name, plan, is_personal")
    .order("is_personal", { ascending: false })
    .order("created_at", { ascending: true });
  return data ?? [];
}
