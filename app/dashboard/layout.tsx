import type { Metadata } from "next";

import { DashboardNav } from "@/components/DashboardNav";
import { getCurrentOrg, listUserOrgs } from "@/lib/org";
import { getPlan } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [org, orgs] = await Promise.all([getCurrentOrg(), listUserOrgs()]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      {org ? (
        <DashboardNav
          orgs={orgs}
          currentOrgId={org.id}
          plan={getPlan(org.plan)}
          role={org.role}
        />
      ) : null}
      {children}
    </div>
  );
}
