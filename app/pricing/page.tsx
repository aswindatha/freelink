import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";

import { PricingPlans } from "@/components/PricingPlans";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "FreeLink plans — stay free for personal use, or upgrade for custom domains, teams, and an API.",
  alternates: { canonical: "/pricing" },
};

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="container py-14 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          Simple, honest pricing
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          FreeLink stays free and privacy-first forever. Upgrade only when you
          need custom domains, team seats, and an API.
        </p>
      </div>

      <PricingPlans
        isAuthed={Boolean(user)}
        highlight="pro"
        className="mt-12"
        footer={
          <p className="mt-10 text-center text-sm text-muted-foreground">
            <Check className="mr-1 inline h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            We never store IP addresses on any plan.{" "}
            <Minus className="mx-1 inline h-4 w-4" />
            Cancel anytime.
          </p>
        }
      />
    </div>
  );
}
