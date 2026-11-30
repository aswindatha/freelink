import { NextResponse } from "next/server";

import { getCurrentOrg } from "@/lib/org";
import { getStripe, isBillingEnabled } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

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
  if (org.role !== "owner" && org.role !== "admin") {
    return NextResponse.json(
      { error: "Only workspace admins can manage billing." },
      { status: 403 },
    );
  }

  const admin = createAdminClient();
  const { data: customer } = await admin
    .from("stripe_customers")
    .select("customer_id")
    .eq("org_id", org.id)
    .maybeSingle();

  if (!customer?.customer_id) {
    return NextResponse.json(
      { error: "No billing account yet. Subscribe to a plan first." },
      { status: 400 },
    );
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin
  ).replace(/\/+$/, "");

  try {
    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: customer.customer_id,
      return_url: `${appUrl}/dashboard/settings/billing`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Portal session failed", error);
    return NextResponse.json(
      { error: "Could not open the billing portal." },
      { status: 500 },
    );
  }
}
