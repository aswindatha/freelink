import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  PLANS,
  featureEnabled,
  getPlan,
  planForPriceId,
  priceIdForPlan,
  withinLimit,
} from "@/lib/plans";

describe("plans config", () => {
  it("falls back to the free plan for unknown ids", () => {
    expect(getPlan("nope").id).toBe("free");
    expect(getPlan(null).id).toBe("free");
    expect(getPlan(undefined).id).toBe("free");
  });

  it("returns the requested plan for known ids", () => {
    expect(getPlan("pro").id).toBe("pro");
    expect(getPlan("team").id).toBe("team");
  });

  it("free plan gates all paid features off", () => {
    const free = PLANS.free;
    expect(free.features.customDomain).toBe(false);
    expect(free.features.linkExpiry).toBe(false);
    expect(free.features.passwordLinks).toBe(false);
    expect(free.features.api).toBe(false);
    expect(free.limits.maxDomains).toBe(0);
  });

  it("paid plans enable the feature set", () => {
    for (const id of ["pro", "team"] as const) {
      expect(featureEnabled(id, "customDomain")).toBe(true);
      expect(featureEnabled(id, "api")).toBe(true);
    }
    expect(featureEnabled("free", "customDomain")).toBe(false);
  });

  it("limits increase monotonically across tiers", () => {
    expect(PLANS.pro.limits.maxLinks).toBeGreaterThan(
      PLANS.free.limits.maxLinks,
    );
    expect(PLANS.team.limits.maxMembers).toBeGreaterThan(
      PLANS.pro.limits.maxMembers,
    );
    expect(PLANS.team.limits.retentionDays).toBeGreaterThanOrEqual(
      PLANS.pro.limits.retentionDays,
    );
  });
});

describe("quota helper", () => {
  it("treats Infinity as unlimited", () => {
    expect(withinLimit(999999, Number.POSITIVE_INFINITY)).toBe(true);
  });

  it("allows strictly under the limit and blocks at or over it", () => {
    expect(withinLimit(49, 50)).toBe(true);
    expect(withinLimit(50, 50)).toBe(false);
    expect(withinLimit(51, 50)).toBe(false);
  });

  it("blocks any creation when the limit is zero", () => {
    expect(withinLimit(0, 0)).toBe(false);
  });
});

describe("stripe price mapping", () => {
  const original = { ...process.env };

  beforeEach(() => {
    process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO = "price_pro_test";
    process.env.NEXT_PUBLIC_STRIPE_PRICE_TEAM = "price_team_test";
  });

  afterEach(() => {
    process.env = { ...original };
  });

  it("maps plan ids to price ids and back", () => {
    expect(priceIdForPlan("pro")).toBe("price_pro_test");
    expect(priceIdForPlan("team")).toBe("price_team_test");
    expect(priceIdForPlan("free")).toBeUndefined();
    expect(planForPriceId("price_pro_test")).toBe("pro");
    expect(planForPriceId("price_team_test")).toBe("team");
  });

  it("defaults unknown prices to the free plan", () => {
    expect(planForPriceId("price_unknown")).toBe("free");
    expect(planForPriceId(null)).toBe("free");
  });
});
