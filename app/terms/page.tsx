import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that govern use of FreeLink, open source and hosted.",
  alternates: { canonical: "/terms" },
};

export const dynamic = "force-dynamic";

const UPDATED = "2026";

export default function TermsPage() {
  return (
    <div className="container max-w-3xl py-14 sm:py-20">
      <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
        <FileText className="h-4 w-4" />
        Fair, plain terms
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated {UPDATED}</p>

      <div className="mt-8 space-y-8 text-[15px] leading-7 text-foreground/90">
        <section>
          <h2 className="text-xl font-semibold">1. About the service</h2>
          <p className="mt-2">
            FreeLink is an open-source URL shortener (MIT licensed) that can be
            self-hosted, and a hosted service offered by the operator of a given
            deployment. These terms apply to your use of a hosted deployment. The
            self-hosted software is governed by its MIT license instead.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">2. Your account</h2>
          <p className="mt-2">
            You are responsible for maintaining the security of your account and
            for activity under it. You must provide accurate information and use
            the service lawfully. Workspaces have an owner who can manage members,
            domains and billing for that workspace.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">3. Acceptable use</h2>
          <p className="mt-2">You agree not to use FreeLink to:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              shorten links to malware, phishing, spam, or content that is illegal
              or infringes others&apos; rights;
            </li>
            <li>
              evade our plan limits or abuse the redirect and analytics systems;
            </li>
            <li>
              attempt to disrupt, reverse-engineer for circumvention, or
              unauthorized-access the service or its infrastructure.
            </li>
          </ul>
          <p className="mt-2">
            We may suspend or terminate deployments that host clearly abusive
            content, with notice where practicable.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">4. Plans, billing & renewals</h2>
          <p className="mt-2">
            Paid plans are billed in advance on a monthly cycle through Stripe.
            Subscriptions renew automatically until cancelled. You can cancel at
            any time via the billing portal; your plan remains active until the end
            of the current period. Fees are generally non-refundable except where
            required by law or when we materially fail to provide the service. If a
            renewal charge fails, paid features may be downgraded to the Free plan
            until payment is resolved.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">5. Limits & availability</h2>
          <p className="mt-2">
            Plans include usage limits (links, members, domains, analytics
            retention) enforced server-side. We aim for high availability but the
            service is provided without a contractual uptime guarantee unless a
            separate agreement says otherwise.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">6. Your data</h2>
          <p className="mt-2">
            You keep all rights to the links and content you create. We process
            click analytics as described in our{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>
            . We never store IP addresses and never use advertising trackers.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">7. Disclaimers & liability</h2>
          <p className="mt-2">
            The service is provided &quot;as is&quot; without warranties of any
            kind, to the maximum extent permitted by law. To the maximum extent
            permitted, the operator&apos;s aggregate liability arising from your use
            of the service is limited to the amount you paid in the twelve months
            before the claim.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">8. Changes</h2>
          <p className="mt-2">
            We may update these terms. For material changes affecting a paid
            subscription we will give reasonable notice (for example, by email or an
            in-app notice). Continued use after changes take effect means you accept
            them.
          </p>
        </section>
      </div>
    </div>
  );
}
