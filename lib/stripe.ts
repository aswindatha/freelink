import Stripe from "stripe";

let cached: Stripe | null = null;

/** Billing is optional; without a secret key the app runs fully on the free tier. */
export function isBillingEnabled(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "Stripe is not configured. Set STRIPE_SECRET_KEY to enable billing.",
    );
  }
  if (!cached) {
    cached = new Stripe(key);
  }
  return cached;
}
