import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer id="privacy" className="mt-24 border-t bg-muted/30">
      <div className="container flex flex-col gap-8 py-10">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <Logo />
            <p className="text-sm text-muted-foreground">
              A free, open-source Bitly alternative. MIT licensed.
            </p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
            <Link
              href="/dashboard"
              className="transition-colors hover:text-foreground"
            >
              Dashboard
            </Link>
            <Link
              href="/login"
              className="transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/pricing"
              className="transition-colors hover:text-foreground"
            >
              Pricing
            </Link>
            <Link
              href="/privacy"
              className="transition-colors hover:text-foreground"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="transition-colors hover:text-foreground"
            >
              Terms
            </Link>
            <Link
              href="/signup"
              className="transition-colors hover:text-foreground"
            >
              Sign up
            </Link>
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            We do not store IP addresses. Analytics are aggregated and
            privacy-friendly.
          </p>
          <p>© {new Date().getFullYear()} FreeLink contributors</p>
        </div>
      </div>
    </footer>
  );
}
