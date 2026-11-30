import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, ShieldCheck, Zap } from "lucide-react";

import { AuthForm } from "@/components/AuthForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your FreeLink dashboard.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const error = typeof params.error === "string" ? params.error : undefined;

  return (
    <div className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
      <div className="grid w-full max-w-5xl items-center gap-12 lg:grid-cols-2">
        <div className="hidden lg:block">
          <h2 className="text-balance text-4xl font-bold tracking-tight">
            Analytics without the surveillance.
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Sign in to see every click on your links — aggregated by country,
            device, and referrer, never tied to a person.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">Edge-fast redirects</p>
                <p className="text-muted-foreground">
                  Millisecond responses from the edge, worldwide.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BarChart3 className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">Private click analytics</p>
                <p className="text-muted-foreground">
                  Seven-day trends and breakdowns, owned by you.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="font-medium">No IP addresses stored</p>
                <p className="text-muted-foreground">
                  Privacy-friendly by architecture, not by policy.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <Card className="w-full max-w-md justify-self-center lg:justify-self-end">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>
              Sign in to manage your links and analytics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AuthForm mode="login" nextPath={next} initialError={error} />
            <p className="mt-6 text-center text-xs text-muted-foreground">
              By continuing you agree to keep it friendly and{" "}
              <Link
                href="/#privacy"
                className="underline underline-offset-4 hover:text-foreground"
              >
                privacy-first
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
