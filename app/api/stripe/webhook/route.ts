import { NextResponse } from "next/server";
import Stripe from "stripe";

import { planForPriceId } from "@/lib/plans";
import { getStripe, isBillingEnabled } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { PlanId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

function periodEnd(sub: Stripe.Subscription): string | null {
  const anySub = sub as unknown as { current_period_end?: number };
  const item = sub.items?.data?.[0] as unknown as
    | { current_period_end?: number }
    | undefined;
  const ts = anySub.current_period_end ?? item?.current_period_end;
  return ts ? new Date(ts * 1000).toISOString() : null;
}

async function applySubscription(
  admin: SupabaseClient<Database>,
  args: {
    orgId: string;
    subscriptionId: string;
    priceId: string | null;
    status: string;
    plan: PlanId;
    currentPeriodEnd: string | null;
  },
) {
  const active = ACTIVE_STATUSES.has(args.status);
  const effectivePlan: PlanId = active ? args.plan : "free";

  const { error: subError } = await admin.from("stripe_subscriptions").upsert(
    {
      org_id: args.orgId,
      subscription_id: args.subscriptionId,
      price_id: args.priceId,
      status: args.status,
      plan: effectivePlan,
      current_period_end: args.currentPeriodEnd,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "org_id" },
  );
  if (subError) console.error("stripe_subscriptions upsert failed", subError);

  const { error: orgError } = await admin
    .from("organizations")
    .update({ plan: effectivePlan })
    .eq("id", args.orgId);
  if (orgError) console.error("organization plan update failed", orgError);
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !isBillingEnabled()) {
    return new NextResponse("Webhook not configured", { status: 501 });
  }

  const signature = request.headers.get("stripe-signature");
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature ?? "", secret);
  } catch (error) {
    console.error("Stripe webhook signature verification failed", error);
    return new NextResponse("Invalid signature", { status: 400 });
  }

  const admin = createAdminClient();

  // Idempotency: a duplicate delivery hits the primary key and short-circuits.
  const { error: dupError } = await admin
    .from("stripe_events")
    .insert({ id: event.id, type: event.type });
  if (dupError && dupError.code === "23505") {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const orgId = sub.metadata?.org_id;
        if (!orgId) break;
        const priceId = sub.items?.data?.[0]?.price?.id ?? null;
        await applySubscription(admin, {
          orgId,
          subscriptionId: sub.id,
          priceId,
          status: sub.status,
          plan: planForPriceId(priceId),
          currentPeriodEnd: periodEnd(sub),
        });
        break;
      }
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orgId = session.client_reference_id ?? undefined;
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        if (!orgId || !subscriptionId) break;
        // The session object doesn't expose the recurring price directly, so
        // retrieve the subscription (this event also carries subscription.created,
        // which is authoritative; this path is a belt-and-suspenders safety net).
        const sub = await getStripe().subscriptions.retrieve(subscriptionId);
        const priceId = sub.items?.data?.[0]?.price?.id ?? null;
        await applySubscription(admin, {
          orgId,
          subscriptionId,
          priceId,
          status: sub.status,
          plan: planForPriceId(priceId),
          currentPeriodEnd: periodEnd(sub),
        });
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("Stripe webhook handling failed", error);
    // Return 200 to stop retries for handled-but-failed events; log for review.
    return NextResponse.json({ received: true, error: true });
  }

  return NextResponse.json({ received: true });
}
