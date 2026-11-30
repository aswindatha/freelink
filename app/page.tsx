import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Gauge,
  Globe2,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";

import { ShortenForm } from "@/components/ShortenForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

const features = [
  {
    icon: Zap,
    title: "Edge-fast redirects",
    description:
      "Every short link resolves on Vercel's Edge Runtime close to your visitors, with click logging that never delays the redirect.",
  },
  {
    icon: BarChart3,
    title: "Analytics that matter",
    description:
      "See total clicks, a 7-day trend, top countries, and device breakdowns — enough insight without invasive tracking.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy by design",
    description:
      "No IP addresses, no fingerprinting, no cross-site cookies. Clicks are aggregated and readable only by the link owner.",
  },
];

const steps = [
  {
    icon: Sparkles,
    step: "01",
    title: "Create your free account",
    description:
      "Email and password, powered by Supabase Auth. No credit card and no subscription tiers.",
  },
  {
    icon: LinkIcon,
    step: "02",
    title: "Paste and shorten",
    description:
      "Drop in any long URL, choose a memorable alias if you like, and get a clean short link instantly.",
  },
  {
    icon: Globe2,
    step: "03",
    title: "Share and measure",
    description:
      "Watch clicks, countries, devices, and referrers roll in from your private dashboard.",
  },
];

function LinkIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

export default async function HomePage() {
  let isAuthenticated = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isAuthenticated = Boolean(user);
  } catch {
    isAuthenticated = false;
  }

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="hero-grid pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="glow pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/3"
        />
        <div className="container relative flex flex-col items-center pb-20 pt-16 text-center sm:pt-24">
          <Badge
            variant="outline"
            className="gap-1.5 border-primary/25 bg-background/70 px-3 py-1 text-xs backdrop-blur"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Open source · MIT licensed · Privacy-first
          </Badge>

          <h1 className="mt-6 max-w-4xl text-balance text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            Shorten links.{" "}
            <span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
              Own your data.
            </span>{" "}
            Free forever.
          </h1>

          <p className="mt-5 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            FreeLink is a free, open-source Bitly alternative with a
            millisecond redirect engine and private click analytics. No IP
            addresses. No tracking pixels. No surprise bills.
          </p>

          <div className="mt-10 w-full max-w-2xl text-left">
            <ShortenForm
              isAuthenticated={isAuthenticated}
              autoFocus={false}
            />
          </div>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[
              "No IP addresses stored",
              "Edge-runtime redirects",
              "Your data, your database",
            ].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need. Nothing you don&apos;t.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Bitly-grade essentials built on a stack you can read, fork, and
            self-host.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="group border-border/70 transition-shadow hover:shadow-md"
            >
              <CardHeader>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:-rotate-3">
                  <feature.icon className="h-5 w-5" />
                </div>
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription className="leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-y bg-muted/30 py-16 sm:py-20"
      >
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Live in under a minute
            </h2>
            <p className="mt-3 text-muted-foreground">
              Three steps from long URL to measurable short link.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.step}
                className="relative rounded-xl border bg-background p-6"
              >
                <span className="absolute right-5 top-5 font-mono text-xs text-muted-foreground">
                  {step.step}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <step.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Open source */}
      <section className="container py-16 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Badge variant="secondary" className="gap-1.5">
              <Terminal className="h-3.5 w-3.5" />
              Open source to the core
            </Badge>
            <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
              Your links. Your database. Your rules.
            </h2>
            <p className="mt-4 text-muted-foreground">
              FreeLink runs entirely on free tiers: Next.js on Vercel, Supabase
              for Postgres and Auth. Fork the repository, deploy it under your
              own domain, and never worry about a per-seat price again.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Next.js 15 App Router with server actions",
                "Supabase Postgres with row-level security on every table",
                "Edge Runtime redirects, async click logging",
                "MIT licensed — audit it, extend it, self-host it",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Card className="overflow-hidden border-border/70">
            <CardHeader className="border-b bg-muted/50">
              <CardTitle className="text-base">Built with</CardTitle>
              <CardDescription>
                Free tiers cover thousands of links and clicks.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 pt-6 sm:grid-cols-2">
              {[
                { name: "Next.js 15", note: "App Router + Edge" },
                { name: "Supabase", note: "Postgres + Auth + RLS" },
                { name: "Tailwind CSS", note: "shadcn/ui components" },
                { name: "Recharts", note: "7-day click trends" },
              ].map((item) => (
                <div
                  key={item.name}
                  className="rounded-lg border bg-background p-4"
                >
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.note}
                  </p>
                </div>
              ))}
              <div className="rounded-lg border bg-background p-4">
                <p className="text-sm font-semibold">Vercel Hobby</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  100 GB bandwidth / month
                </p>
              </div>
              <div className="rounded-lg border bg-background p-4">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <LockKeyhole className="h-3.5 w-3.5" /> MIT License
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Fork it today
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-8 pt-4">
        <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-purple-500/10 px-6 py-14 text-center sm:px-12">
          <div
            aria-hidden="true"
            className="glow pointer-events-none absolute -right-24 -top-24 h-72 w-72"
          />
          <Gauge className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight">
            Ready to own your links?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Create an account and shorten your first link in less than a
            minute. Free forever, no credit card required.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href={isAuthenticated ? "/dashboard" : "/signup"}>
                {isAuthenticated ? "Open dashboard" : "Get started free"}
                <ArrowRight />
              </Link>
            </Button>
            {!isAuthenticated ? (
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Sign in</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
