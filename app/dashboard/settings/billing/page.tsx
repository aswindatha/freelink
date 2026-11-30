import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard } from "lucide-react";

import { ManageBillingButton } from "@/components/ManageBillingButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getCurrentOrg } from "@/lib/org";
import { getPlan } from "@/lib/plans";
import { isBillingEnabled } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import type { SubscriptionInfo } from "@/lib/types";

export const metadata: Metadata = {
  title: "Billing",
  description: "Manage your workspace plan, usage and invoices.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function UsageRow({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number;
}) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const nearLimit = limit !== Number.POSITIVE_INFINITY && used >= limit;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">
          {used} / {limit === Number.POSITIVE_INFINITY ? "∞" : limit}
        </span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={
            nearLimit
              ? "h-full rounded-full bg-destructive"
              : "h-full rounded-full bg-primary"
          }
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default async function BillingPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login?next=/dashboard/settings/billing");

  const supabase = await createClient();
  const plan = getPlan(org.plan);
  const canManage = org.role === "owner" || org.role === "admin";

  const [linksResult, domainsResult, membersResult, subResult] =
    await Promise.all([
      supabase
        .from("links")
        .select("id", { count: "exact", head: true })
        .eq("org_id", org.id),
      supabase
        .from("domains")
        .select("id", { count: "exact", head: true })
        .eq("org_id", org.id)
        .in("status", ["active", "verified", "pending"]),
      supabase.rpc("org_members", { p_org: org.id }),
      supabase
        .from("stripe_subscriptions")
        .select("plan, status, current_period_end")
        .eq("org_id", org.id)
        .maybeSingle(),
    ]);

  const usedLinks = linksResult.count ?? 0;
  const usedDomains = domainsResult.count ?? 0;
  const usedMembers = Array.isArray(membersResult.data)
    ? membersResult.data.length
    : 1;
  const subscription = (subResult.data ?? null) as SubscriptionInfo | null;

  const periodEnd = subscription?.current_period_end
    ? new Date(subscription.current_period_end).toLocaleDateString()
    : null;
  const activeSub =
    subscription?.status === "active" || subscription?.status === "trialing";

  return (
    <div className="container py-10 sm:py-12">
      <div>
        <p className="text-sm font-medium text-primary">Settings</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the plan for <span className="font-medium">{org.name}</span>.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b py-4">
            <h2 className="font-semibold leading-none tracking-tight">
              Current plan
            </h2>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-lg font-semibold">{plan.name}</p>
                  <p className="text-sm text-muted-foreground">
                    ${plan.priceMonthly}/month
                  </p>
                </div>
              </div>
              {subscription?.status ? (
                <Badge variant={activeSub ? "success" : "secondary"}>
                  {subscription.status}
                </Badge>
              ) : (
                <Badge variant="secondary">Free</Badge>
              )}
            </div>

            {periodEnd ? (
              <p className="text-sm text-muted-foreground">
                {activeSub
                  ? `Renews on ${periodEnd}.`
                  : `Current period ends ${periodEnd}.`}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-3">
              {plan.id !== "team" ? (
                <Button asChild>
                  <Link href="/pricing">
                    {plan.id === "free" ? "Upgrade plan" : "Change plan"}
                  </Link>
                </Button>
              ) : null}
              {subscription && canManage ? <ManageBillingButton /> : null}
            </div>

            {!isBillingEnabled() ? (
              <p className="rounded-md border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
                Billing is not configured on this deployment. Set{" "}
                <span className="font-mono">STRIPE_SECRET_KEY</span> and price IDs
                to enable upgrades. The core app stays free.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b py-4">
            <h2 className="font-semibold leading-none tracking-tight">
              Usage
            </h2>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <UsageRow
              label="Links"
              used={usedLinks}
              limit={plan.limits.maxLinks}
            />
            <UsageRow
              label="Custom domains"
              used={usedDomains}
              limit={plan.limits.maxDomains}
            />
            <UsageRow
              label="Team members"
              used={usedMembers}
              limit={plan.limits.maxMembers}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
