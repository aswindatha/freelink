import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, Link2, MousePointerClick, ShieldCheck } from "lucide-react";

import { CreateLinkButton } from "@/components/CreateLinkButton";
import { LinkTable } from "@/components/LinkTable";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getCurrentOrg } from "@/lib/org";
import { getPlan } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import type { LinkWithClicks } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Manage your FreeLink short links and analytics.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const org = await getCurrentOrg();
  if (!org) {
    redirect("/login?next=/dashboard");
  }
  const plan = getPlan(org.plan);

  const [linksResult, countsResult, domainsResult] = await Promise.all([
    supabase
      .from("links")
      .select(
        "id, user_id, org_id, domain_id, code, destination_url, is_active, expires_at, password_hash, created_at",
      )
      .eq("org_id", org.id)
      .order("created_at", { ascending: false }),
    supabase.rpc("link_click_counts", { p_org: org.id }),
    supabase
      .from("domains")
      .select("id, hostname")
      .eq("org_id", org.id)
      .in("status", ["active", "verified"])
      .order("hostname"),
  ]);

  if (linksResult.error) {
    console.error("Failed to load links", linksResult.error);
  }
  if (countsResult.error) {
    console.error("Failed to load click counts", countsResult.error);
  }

  const countByLink = new Map(
    (countsResult.data ?? []).map((row) => [row.link_id, Number(row.clicks)]),
  );

  const links: LinkWithClicks[] = (linksResult.data ?? []).map((link) => ({
    ...link,
    clicks: countByLink.get(link.id) ?? 0,
  }));

  const totalClicks = links.reduce((sum, link) => sum + link.clicks, 0);
  const averageClicks =
    links.length > 0 ? Math.round(totalClicks / links.length) : 0;

  return (
    <div className="container py-10 sm:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Dashboard</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {org.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {links.length === 0
              ? "Create your first short link to get started."
              : `${formatNumber(links.length)} of ${formatNumber(
                  plan.limits.maxLinks,
                )} links · ${formatNumber(totalClicks)} total clicks`}
          </p>
        </div>
        <CreateLinkButton
          domains={domainsResult.data ?? []}
          features={plan.features}
        />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Link2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Total links</p>
              <p className="text-3xl font-bold tabular-nums">
                {formatNumber(links.length)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <MousePointerClick className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Total clicks</p>
              <p className="text-3xl font-bold tabular-nums">
                {formatNumber(totalClicks)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardContent className="flex items-center gap-4 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">
                Avg. clicks per link
              </p>
              <p className="text-3xl font-bold tabular-nums">
                {formatNumber(averageClicks)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {linksResult.error ? (
        <div
          role="alert"
          className="mt-8 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          We couldn&apos;t load your links. Confirm that{" "}
          <code className="font-mono">supabase/schema.sql</code> has been run
          and that your environment variables are set.
        </div>
      ) : null}

      <Card className="mt-8 overflow-hidden">
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b py-4">
          <div>
            <h2 className="font-semibold leading-none tracking-tight">
              All links
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Click a short code to inspect its analytics.
            </p>
          </div>
          <Badge variant="secondary" className="hidden sm:inline-flex">
            {formatNumber(links.length)}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <LinkTable links={links} />
        </CardContent>
      </Card>

      <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        We do not store IP addresses. Analytics are aggregated and
        privacy-friendly. Read more{" "}
        <Link
          href="/#privacy"
          className="underline underline-offset-4 hover:text-foreground"
        >
          here
        </Link>
        .
      </p>
    </div>
  );
}
