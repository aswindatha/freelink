import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, CircleDollarSign, Link2, ShieldCheck } from "lucide-react";

import { AuthForm } from "@/components/AuthForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Create your free account",
  description:
    "Create a free FreeLink account and start shortening links with private analytics.",
  robots: { index: false, follow: false },
};

interface SignupPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;

  return (
    <div className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <h2 className="text-balance text-4xl font-bold tracking-tight">
            Free forever. No credit card. No catch.
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Join FreeLink and get a private analytics dashboard for every link
            you share. Built on open source, deployed on free tiers.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Link2 className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">Unlimited short links</p>
                <p className="text-muted-foreground">
                  Custom aliases and six-character codes.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BarChart3 className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">Clicks, countries, devices</p>
                <p className="text-muted-foreground">
                  A clear picture of what your audience actually does.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">Private by default</p>
                <p className="text-muted-foreground">
                  Row-level security keeps your links yours.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <CircleDollarSign className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">$0, not $29/month</p>
                <p className="text-muted-foreground">
                  MIT licensed and deployable on free tiers.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <Card className="w-full max-w-md justify-self-center lg:justify-self-end">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Create your account</CardTitle>
            <CardDescription>
              Start shortening links with private analytics in a minute.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AuthForm mode="signup" nextPath={next} initialError={error} />
            <p className="mt-6 text-center text-xs text-muted-foreground">
              We&apos;ll send a confirmation link if email confirmation is
              enabled in your Supabase project.{" "}
              <Link
                href="/#privacy"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Privacy details
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
