"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, Globe2, Link2, Users } from "lucide-react";

import { OrgSwitcher } from "@/components/OrgSwitcher";
import { Badge } from "@/components/ui/badge";
import type { PlanConfig } from "@/lib/plans";
import type { OrgRole } from "@/lib/types";
import { cn } from "@/lib/utils";

type OrgSummary = {
  id: string;
  name: string;
  plan: string;
  is_personal: boolean;
};

interface DashboardNavProps {
  orgs: OrgSummary[];
  currentOrgId: string;
  plan: PlanConfig;
  role: OrgRole;
}

const TABS: {
  href: string;
  label: string;
  icon: typeof Link2;
  exact?: boolean;
}[] = [
  { href: "/dashboard", label: "Links", icon: Link2, exact: true },
  { href: "/dashboard/team", label: "Team", icon: Users },
  { href: "/dashboard/domains", label: "Domains", icon: Globe2 },
  { href: "/dashboard/settings/billing", label: "Billing", icon: CreditCard },
];

export function DashboardNav({
  orgs,
  currentOrgId,
  plan,
  role,
}: DashboardNavProps) {
  const pathname = usePathname();

  const canManage = role === "owner" || role === "admin";

  return (
    <div className="border-b bg-muted/30">
      <div className="container flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <OrgSwitcher orgs={orgs as never} currentOrgId={currentOrgId} />
          <Badge variant={plan.id === "free" ? "secondary" : "success"}>
            {plan.name} plan
          </Badge>
        </div>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const active = tab.exact
              ? pathname === tab.href
              : pathname.startsWith(tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {!canManage ? (
        <div className="container pb-3">
          <p className="text-xs text-muted-foreground">
            You have view and edit access. Only admins can manage members,
            domains, and billing.
          </p>
        </div>
      ) : null}
    </div>
  );
}
