import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How FreeLink handles data. We are privacy-first: no IP addresses, no trackers, no selling your data.",
  alternates: { canonical: "/privacy" },
};

export const dynamic = "force-dynamic";

const UPDATED = "2026";

export default function PrivacyPage() {
  return (
    <div className="container max-w-3xl py-14 sm:py-20">
      <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
        <ShieldCheck className="h-4 w-4" />
        Privacy-first by design
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated {UPDATED}</p>

      <div className="mt-8 space-y-8 text-[15px] leading-7 text-foreground/90">
        <section>
          <h2 className="text-xl font-semibold">The short version</h2>
          <p className="mt-2">
            FreeLink is built to prove that useful link analytics do not require
            spying on people. We <strong>never store IP addresses</strong>, we do
            not use advertising trackers or fingerprinting, and we do not sell or
            share your data. Everything below just spells that out in detail.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">What we collect</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Account data:</strong> your email address and a hashed
              password, used to sign in and manage your workspace.
            </li>
            <li>
              <strong>Links you create:</strong> the destination URL, short code,
              optional alias, expiry and password hash you set.
            </li>
            <li>
              <strong>Aggregated click events:</strong> a timestamp, coarse
              country (derived from the request region), a device-type bucket
              (mobile/desktop/tablet), a browser family, and the referring
              domain. These are derived at request time and{" "}
              <strong>no IP address is ever written to storage</strong>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">What we do not collect</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>IP addresses, in any form (full, partial, or hashed).</li>
            <li>Cross-site tracking identifiers or advertising cookies.</li>
            <li>Browser fingerprinting signals.</li>
            <li>
              Payment card details — billing is handled entirely by Stripe on
              their hosted Checkout and Portal pages. We only keep a Stripe
              customer/subscription reference so we know which plan is active.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">How we use data</h2>
          <p className="mt-2">
            Click events are used only to render the analytics dashboards in your
            own workspace. We use plan and usage counts to enforce the limits of
            your chosen tier. We may email you for account security, workspace
            invitations, and (optionally) service notices.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Hosting & subprocessors</h2>
          <p className="mt-2">
            The application is open source (MIT) and self-hostable. When you use a
            hosted deployment, data is processed by the infrastructure the
            operator configures — typically Supabase (database and auth), Vercel
            (hosting and edge functions), and Stripe (billing). Each of these is a
            subprocessor for the operator of that deployment, not for us directly.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Retention</h2>
          <p className="mt-2">
            Click data is retained for the window included in your plan (Free: 30
            days, Pro: 365 days, Team: 730 days) and then pruned. Deleting a link
            deletes its click history. Closing your workspace removes your account
            data.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Your rights</h2>
          <p className="mt-2">
            You can export or delete your data from the dashboard at any time. To
            request deletion of an account and all associated data, contact the
            operator of your deployment. We honor data deletion and export
            requests consistent with GDPR and CCPA.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Questions</h2>
          <p className="mt-2">
            Read our{" "}
            <Link href="/terms" className="underline">
              Terms of Service
            </Link>{" "}
            or reach out to the operator of the deployment you are using.
          </p>
        </section>
      </div>
    </div>
  );
}
