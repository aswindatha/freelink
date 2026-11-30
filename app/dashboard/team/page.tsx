import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { TeamPanel } from "@/components/TeamPanel";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getCurrentOrg } from "@/lib/org";
import { getPlan } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import type { OrgMember } from "@/lib/types";

export const metadata: Metadata = {
  title: "Team",
  description: "Manage who can access this workspace.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login?next=/dashboard/team");

  const supabase = await createClient();
  const canManage = org.role === "owner" || org.role === "admin";
  const plan = getPlan(org.plan);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [membersResult, invitesResult] = await Promise.all([
    supabase.rpc("org_members", { p_org: org.id }),
    canManage
      ? supabase
          .from("invitations")
          .select("id, email, role, token, expires_at, created_at")
          .eq("org_id", org.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const members: OrgMember[] = (membersResult.data ?? []).map((row) => ({
    user_id: row.user_id,
    role: row.role as OrgMember["role"],
    joined_at: row.joined_at,
    email: row.email,
  }));

  return (
    <div className="container py-10 sm:py-12">
      <div>
        <p className="text-sm font-medium text-primary">Team</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Members</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {members.length} of {plan.limits.maxMembers} seats used in{" "}
          {org.name}.
        </p>
      </div>

      <Card className="mt-8 overflow-hidden">
        <CardHeader className="border-b py-4">
          <h2 className="font-semibold leading-none tracking-tight">
            Workspace access
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          <TeamPanel
            members={members}
            invitations={invitesResult.data ?? []}
            canManage={canManage}
            currentUserId={user?.id ?? null}
            maxMembers={plan.limits.maxMembers}
            planName={plan.name}
          />
        </CardContent>
      </Card>
    </div>
  );
}
