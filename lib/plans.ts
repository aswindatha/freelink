import type { PlanId } from "@/lib/types";

/**
 * Single source of truth for what each plan allows. This is intentionally
 * mirrored conceptually by the Stripe price IDs, but the numbers here are what
 * the app enforces server-side (quotas and feature gates). Keeping the source
 * of truth in code (not the database) means plan changes ship with the app.
 */
export interface PlanConfig {
  id: PlanId;
  name: string;
  priceMonthly: number;
  blurb: string;
  limits: {
    maxLinks: number;
    maxMembers: number;
    maxDomains: number;
    retentionDays: number;
  };
  features: {
    customDomain: boolean;
    linkExpiry: boolean;
    passwordLinks: boolean;
    api: boolean;
  };
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    blurb: "Everything you need to shorten and track links for yourself.",
    limits: { maxLinks: 50, maxMembers: 1, maxDomains: 0, retentionDays: 30 },
    features: {
      customDomain: false,
      linkExpiry: false,
      passwordLinks: false,
      api: false,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthly: 9,
    blurb: "Custom domains, expiring links, and an API for power users.",
    limits: {
      maxLinks: 1000,
      maxMembers: 3,
      maxDomains: 3,
      retentionDays: 365,
    },
    features: {
      customDomain: true,
      linkExpiry: true,
      passwordLinks: true,
      api: true,
    },
  },
  team: {
    id: "team",
    name: "Team",
    priceMonthly: 29,
    blurb: "Shared workspaces, more seats, and higher limits for teams.",
    limits: {
      maxLinks: 10000,
      maxMembers: 20,
      maxDomains: 20,
      retentionDays: 730,
    },
    features: {
      customDomain: true,
      linkExpiry: true,
      passwordLinks: true,
      api: true,
    },
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "pro", "team"];

export function getPlan(id: string | null | undefined): PlanConfig {
  if (id && id in PLANS) return PLANS[id as PlanId];
  return PLANS.free;
}

export type FeatureKey = keyof PlanConfig["features"];

export function featureEnabled(
  planId: string | null | undefined,
  feature: FeatureKey,
): boolean {
  return getPlan(planId).features[feature];
}

/**
 * Pure quota helper shared by the server actions. A limit of Infinity is
 * always satisfied; otherwise usage must stay strictly under the limit (the
 * existing count is checked before inserting a new row).
 */
export function withinLimit(
  used: number,
  limit: number,
): boolean {
  if (limit === Number.POSITIVE_INFINITY) return true;
  return used < limit;
}

export function priceIdForPlan(planId: PlanId): string | undefined {
  if (planId === "pro") return process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO;
  if (planId === "team") return process.env.NEXT_PUBLIC_STRIPE_PRICE_TEAM;
  return undefined;
}

/** Maps a Stripe recurring price ID back to a plan id, for webhook handling. */
export function planForPriceId(priceId: string | null | undefined): PlanId {
  if (!priceId) return "free";
  if (priceId === process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO) return "pro";
  if (priceId === process.env.NEXT_PUBLIC_STRIPE_PRICE_TEAM) return "team";
  return "free";
}
