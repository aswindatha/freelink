"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Minus } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLANS, PLAN_ORDER, type PlanConfig } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PricingPlansProps {
  isAuthed: boolean;
  /** Plan id to visually emphasize (e.g. "pro"). */
  highlight?: PlanId;
  /** Plan the viewer is currently on, so its CTA reads "Current plan". */
  currentPlan?: PlanId;
  className?: string;
  footer?: React.ReactNode;
}

function formatLimit(value: number): string {
  if (value >= 1000000) return `${value / 1000000}M`;
  if (value >= 1000) return `${value / 1000}k`;
  return String(value);
}

function featureLines(
  plan: PlanConfig,
): { label: string; included: boolean }[] {
  const f = plan.features;
  const l = plan.limits;
  return [
    {
      label: `${l.maxLinks === Infinity ? "Unlimited" : formatLimit(l.maxLinks)} links`,
      included: true,
    },
    {
      label:
        l.maxMembers === Infinity
          ? "Unlimited team members"
          : l.maxMembers > 1
            ? `${l.maxMembers} team members`
            : "Single user",
      included: l.maxMembers > 1,
    },
    {
      label:
        l.maxDomains === 0
          ? "Custom domains"
          : `${l.maxDomains === Infinity ? "Unlimited" : l.maxDomains} custom domains`,
      included: l.maxDomains > 0,
    },
    { label: `${l.retentionDays}-day analytics retention`, included: true },
    { label: "Link expiry", included: f.linkExpiry },
    { label: "Password-protected links", included: f.passwordLinks },
    { label: "API access", included: f.api },
  ];
}

export function PricingPlans({
  isAuthed,
  highlight,
  currentPlan,
  className,
  footer,
}: PricingPlansProps) {
  const router = useRouter();
  const [pending, setPending] = React.useState<PlanId | null>(null);

  async function subscribe(planId: PlanId) {
    if (!isAuthed) {
      router.push("/signup?next=/pricing");
      return;
    }
    setPending(planId);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      toast.error("Could not start checkout", {
        description: data.error ?? "Please try again.",
      });
    } catch {
      toast.error("Could not start checkout", {
        description: "Network error. Please try again.",
      });
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <div className={cn("grid items-stretch gap-6 md:grid-cols-3", className)}>
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const isHighlighted = highlight === id;
          const isCurrent = currentPlan === id;
          const isFree = id === "free";
          return (
            <div
              key={id}
              className={cn(
                "relative flex flex-col rounded-xl border bg-card p-6 shadow-sm",
                isHighlighted && "border-primary ring-2 ring-primary/20",
              )}
            >
              {isHighlighted ? (
                <Badge className="absolute -top-3 left-6" variant="default">
                  Most popular
                </Badge>
              ) : null}

              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <p className="mt-1 min-h-[2.5rem] text-sm text-muted-foreground">
                {plan.blurb}
              </p>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-bold tracking-tight">
                  ${plan.priceMonthly}
                </span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>

              <Button
                className="mt-5 w-full"
                variant={isHighlighted ? "default" : "outline"}
                disabled={isCurrent || (!isFree && pending === id)}
                onClick={() =>
                  isFree ? router.push("/dashboard") : subscribe(id)
                }
              >
                {!isFree && pending === id ? (
                  <Loader2 className="animate-spin" />
                ) : null}
                {isCurrent
                  ? "Current plan"
                  : isFree
                    ? "Start free"
                    : `Upgrade to ${plan.name}`}
              </Button>

              <ul className="mt-6 space-y-2.5 text-sm">
                {featureLines(plan).map((line) => (
                  <li key={line.label} className="flex items-start gap-2">
                    {line.included ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                    )}
                    <span
                      className={cn(
                        line.included
                          ? "text-foreground"
                          : "text-muted-foreground/60",
                      )}
                    >
                      {line.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      {footer}
    </>
  );
}
