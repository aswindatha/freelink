import type { AnalyticsPayload, LinkAnalytics } from "@/lib/types";

/**
 * Builds a zero-filled 7-day series in UTC ending today. Days always align
 * with the SQL aggregate in `link_analytics`, which buckets by UTC date.
 */
export function buildAnalytics(
  payload: AnalyticsPayload | null | undefined,
): LinkAnalytics {
  const rows = new Map<string, number>();
  for (const row of payload?.daily ?? []) {
    rows.set(row.day, (rows.get(row.day) ?? 0) + row.clicks);
  }

  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  const dayMs = 86_400_000;

  const daily = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(todayUtc - (6 - index) * dayMs);
    const key = date.toISOString().slice(0, 10);
    return {
      day: key,
      label: date.toLocaleDateString("en-US", {
        weekday: "short",
        timeZone: "UTC",
      }),
      clicks: rows.get(key) ?? 0,
    };
  });

  return {
    total: payload?.total ?? 0,
    daily,
    countries: payload?.countries ?? [],
    devices: payload?.devices ?? [],
    referrers: payload?.referrers ?? [],
  };
}

export function devicePercent(clicks: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((clicks / total) * 100);
}
