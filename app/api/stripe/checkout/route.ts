import { NextResponse } from "next/server";

import { getOrCreateCustomerId } from "@/lib/billing";
import { getCurrentOrg } from "@/lib/org";
import { priceIdForPlan } from "@/lib/plans";
import { getStripe, isBillingEnabled } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import type { PlanId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isBillingEnabled()) {
    return NextResponse.json(
      { error: "Billing is not configured on this deployment." },
      { status: 501 },
    );
  }

  const org = await getCurrentOrg();
  if (!org) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { plan?: string };
  const plan: PlanId = body.plan === "team" ? "team" : "pro";
  const priceId = priceIdForPlan(plan);
  if (!priceId) {
    return NextResponse.json(
      { error: "That plan is unavailable right now." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.json(
      { error: "An email address is required to subscribe." },
      { status: 400 },
    );
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin
  ).replace(/\/+$/, "");

  try {
    const customerId = await getOrCreateCustomerId(org.id, user.email);
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: org.id,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: { metadata: { org_id: org.id, plan } },
      allow_promotion_codes: true,
      success_url: `${appUrl}/dashboard/settings/billing?status=success`,
      cancel_url: `${appUrl}/pricing`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Checkout failed", error);
    return NextResponse.json(
      { error: "Could not start checkout. Please try again." },
      { status: 500 },
    );
  }
}
