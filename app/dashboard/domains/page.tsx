import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DomainsPanel } from "@/components/DomainsPanel";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getCurrentOrg } from "@/lib/org";
import { getPlan } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import type { DomainRecord } from "@/lib/types";

export const metadata: Metadata = {
  title: "Domains",
  description: "Manage custom short-link domains for this workspace.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DomainsPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login?next=/dashboard/domains");

  const supabase = await createClient();
  const canManage = org.role === "owner" || org.role === "admin";
  const plan = getPlan(org.plan);

  const { data } = await supabase
    .from("domains")
    .select(
      "id, org_id, hostname, status, verification_token, is_primary, created_at",
    )
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  const domains = (data ?? []) as DomainRecord[];

  return (
    <div className="container py-10 sm:py-12">
      <div>
        <p className="text-sm font-medium text-primary">Domains</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">
          Custom domains
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Serve your short links from your own domain, e.g.{" "}
          <span className="font-mono">links.acme.com/mycode</span>. {plan.name}{" "}
          plan includes {plan.limits.maxDomains} domain
          {plan.limits.maxDomains === 1 ? "" : "s"}.
        </p>
      </div>

      <Card className="mt-8 overflow-hidden">
        <CardHeader className="border-b py-4">
          <h2 className="font-semibold leading-none tracking-tight">
            Your domains
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          <DomainsPanel domains={domains} canManage={canManage} />
        </CardContent>
      </Card>
    </div>
  );
}
