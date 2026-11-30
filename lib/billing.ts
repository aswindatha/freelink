import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Returns the Stripe customer id for an organization, creating and persisting
 * one on first use. Uses the service-role client because the authenticated
 * role cannot write to stripe_customers.
 */
export async function getOrCreateCustomerId(
  orgId: string,
  email: string,
): Promise<string> {
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("stripe_customers")
    .select("customer_id")
    .eq("org_id", orgId)
    .maybeSingle();

  if (existing?.customer_id) return existing.customer_id;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email,
    metadata: { org_id: orgId },
  });

  const { error } = await admin.from("stripe_customers").insert({
    org_id: orgId,
    customer_id: customer.id,
    email,
  });
  if (error) {
    console.error("Failed to persist Stripe customer", error);
  }

  return customer.id;
}
