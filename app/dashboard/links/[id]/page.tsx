import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ExternalLink,
  Globe2,
  Monitor,
  Smartphone,
  Tablet,
  TrendingUp,
} from "lucide-react";

import { AnalyticsChart } from "@/components/AnalyticsChart";
import { CopyButton } from "@/components/CopyButton";
import { DeleteLinkButton } from "@/components/DeleteLinkButton";
import { LinkStatusToggle } from "@/components/LinkStatusToggle";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildAnalytics, devicePercent } from "@/lib/analytics";
import type { AnalyticsPayload } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";
import {
  countryFlag,
  countryName,
  deviceLabel,
  formatDate,
  formatDateTime,
  formatNumber,
  truncateMiddle,
  UUID_PATTERN,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Link analytics",
  description: "Clicks, countries, and devices for a FreeLink short link.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface LinkAnalyticsPageProps {
  params: Promise<{ id: string }>;
}

async function resolveBaseUrl(): Promise<string> {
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

function DeviceIcon({ type }: { type: string }) {
  if (type === "mobile") return <Smartphone className="h-4 w-4" />;
  if (type === "tablet") return <Tablet className="h-4 w-4" />;
  if (type === "desktop") return <Monitor className="h-4 w-4" />;
  return <Globe2 className="h-4 w-4" />;
}

export default async function LinkAnalyticsPage({
  params,
}: LinkAnalyticsPageProps) {
  const { id } = await params;

  if (!UUID_PATTERN.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/links/${id}`)}`);
  }

  const { data: link, error: linkError } = await supabase
    .from("links")
    .select("id, user_id, code, destination_url, is_active, created_at")
    .eq("id", id)
    .maybeSingle();

  if (linkError) console.error("Failed to load link", linkError);
  if (!link) notFound();

  const { data: analyticsData, error: analyticsError } = await supabase.rpc(
    "link_analytics",
    { p_link_id: link.id },
  );

  if (analyticsError) console.error("Failed to load analytics", analyticsError);

  const stats = buildAnalytics(
    (analyticsData as unknown as AnalyticsPayload | null) ?? null,
  );
  const baseUrl = await resolveBaseUrl();
  const shortUrl = `${baseUrl}/${link.code}`;
  const lastSevenDays = stats.daily.reduce(
    (sum, point) => sum + point.clicks,
    0,
  );
  const topCountry = stats.countries[0];
  const topDevice = stats.devices[0];

  return (
    <div className="container py-10 sm:py-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-3xl font-bold tracking-tight">
              /{link.code}
            </h1>
            {link.is_active ? (
              <Badge variant="success">Active</Badge>
            ) : (
              <Badge variant="secondary">Paused</Badge>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            Created {formatDateTime(link.created_at)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <LinkStatusToggle
            linkId={link.id}
            code={link.code}
            isActive={link.is_active}
          />
          <DeleteLinkButton linkId={link.id} code={link.code} />
        </div>
      </div>

      <Card className="mt-6">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Destination
              </p>
              <a
                href={link.destination_url}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
                title={link.destination_url}
              >
                <span className="truncate">
                  {truncateMiddle(link.destination_url, 72)}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Short link
              </p>
              <p className="mt-1 break-all font-mono text-sm font-semibold">
                {shortUrl}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <CopyButton value={shortUrl} label="Copy short link" />
            <a
              href={shortUrl}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Open short link"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total clicks</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {formatNumber(stats.total)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Last 7 days</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {formatNumber(lastSevenDays)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Top country</p>
            <p className="mt-1 flex items-center gap-2 text-xl font-bold">
              {topCountry ? (
                <>
                  <span aria-hidden="true">
                    {countryFlag(topCountry.country)}
                  </span>
                  <span className="truncate">
                    {countryName(topCountry.country)}
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Top device</p>
            <p className="mt-1 flex items-center gap-2 text-xl font-bold">
              {topDevice ? (
                <>
                  <DeviceIcon type={topDevice.device_type} />
                  {deviceLabel(topDevice.device_type)}
                </>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Clicks over the last 7 days
            </CardTitle>
            <CardDescription className="mt-1">
              Daily clicks in UTC, updated as visits arrive.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="hidden sm:inline-flex">
            {formatNumber(lastSevenDays)} in 7d
          </Badge>
        </CardHeader>
        <CardContent>
          {stats.total === 0 ? (
            <p className="mb-2 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
              No clicks yet. Share your short link to start collecting
              privacy-friendly analytics.
            </p>
          ) : null}
          <AnalyticsChart data={stats.daily} />
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-primary" />
              Top countries
            </CardTitle>
            <CardDescription>
              Aggregated from hosting-provider geo headers. No IP addresses are
              stored.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.countries.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No country data yet.
              </p>
            ) : (
              stats.countries.map((country) => {
                const percent = devicePercent(country.clicks, stats.total);
                return (
                  <div key={country.country}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span aria-hidden="true">
                          {countryFlag(country.country)}
                        </span>
                        <span className="truncate font-medium">
                          {countryName(country.country)}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {country.country}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {formatNumber(country.clicks)} · {percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(percent, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Devices
            </CardTitle>
            <CardDescription>
              Detected from the user-agent at redirect time, then discarded.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.devices.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No device data yet.
              </p>
            ) : (
              stats.devices.map((device) => {
                const percent = devicePercent(device.clicks, stats.total);
                return (
                  <div key={device.device_type}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        <DeviceIcon type={device.device_type} />
                        {deviceLabel(device.device_type)}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatNumber(device.clicks)} · {percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-chart-2"
                        style={{ width: `${Math.max(percent, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ExternalLink className="h-4 w-4 text-primary" />
              Top referrers
            </CardTitle>
            <CardDescription>
              Source domains aggregated from the browser referrer. Direct visits
              and self-referrals are excluded.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.referrers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No referrer data yet.
              </p>
            ) : (
              stats.referrers.map((referrer) => {
                const percent = devicePercent(referrer.clicks, stats.total);
                return (
                  <div key={referrer.domain}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-medium">
                        {referrer.domain}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {formatNumber(referrer.clicks)} · {percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-chart-3"
                        style={{ width: `${Math.max(percent, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        Analytics last updated {formatDate(new Date().toISOString())}. We never
        store IP addresses, cross-site cookies, or personally identifiable
        information.
      </p>
    </div>
  );
}
