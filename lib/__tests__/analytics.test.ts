import { describe, expect, it } from "vitest";

import { buildAnalytics, devicePercent } from "@/lib/analytics";

describe("buildAnalytics", () => {
  it("returns a zero-filled 7-day series for empty payloads", () => {
    const result = buildAnalytics(null);
    expect(result.total).toBe(0);
    expect(result.daily).toHaveLength(7);
    expect(result.daily.every((d) => d.clicks === 0)).toBe(true);
    expect(result.countries).toEqual([]);
    expect(result.devices).toEqual([]);
    expect(result.referrers).toEqual([]);
  });

  it("ends the series on today (UTC) and runs backwards", () => {
    const result = buildAnalytics({});
    const days = result.daily.map((d) => d.day);
    const today = new Date().toISOString().slice(0, 10);
    expect(days[6]).toBe(today);
    // Strictly increasing dates.
    for (let i = 1; i < days.length; i += 1) {
      expect(Date.parse(days[i])).toBeGreaterThan(Date.parse(days[i - 1]));
    }
  });

  it("merges duplicate day rows and fills gaps with zero", () => {
    const today = new Date().toISOString().slice(0, 10);
    const result = buildAnalytics({
      total: 7,
      daily: [
        { day: today, clicks: 3 },
        { day: today, clicks: 4 },
      ],
    });
    const point = result.daily.find((d) => d.day === today);
    expect(point?.clicks).toBe(7);
    expect(result.total).toBe(7);
    // Other days remain zero-filled.
    expect(result.daily.filter((d) => d.day !== today).every((d) => d.clicks === 0)).toBe(true);
  });
});

describe("devicePercent", () => {
  it("guards against divide-by-zero", () => {
    expect(devicePercent(5, 0)).toBe(0);
  });

  it("rounds to the nearest whole percent", () => {
    expect(devicePercent(1, 3)).toBe(33);
    expect(devicePercent(2, 3)).toBe(67);
    expect(devicePercent(10, 10)).toBe(100);
  });
});
