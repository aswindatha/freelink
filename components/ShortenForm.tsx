"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Link2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createLink,
  type CreateLinkResult,
} from "@/lib/actions/links";
import { cn } from "@/lib/utils";

type Success = Extract<CreateLinkResult, { ok: true }>;

interface ShortenFormProps {
  isAuthenticated: boolean;
  onCreated?: (result: Success) => void;
  autoFocus?: boolean;
  variant?: "card" | "plain";
  className?: string;
  domains?: { id: string; hostname: string }[];
  features?: {
    customDomain: boolean;
    linkExpiry: boolean;
    passwordLinks: boolean;
    api: boolean;
  };
}

export function ShortenForm({
  isAuthenticated,
  onCreated,
  autoFocus = false,
  variant = "card",
  className,
  domains,
  features,
}: ShortenFormProps) {
  const router = useRouter();
  const [url, setUrl] = React.useState("");
  const [alias, setAlias] = React.useState("");
  const [domainId, setDomainId] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<Success | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const showAdvanced =
    isAuthenticated &&
    !!features &&
    (features.customDomain || features.linkExpiry || features.passwordLinks);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!isAuthenticated) {
      toast.error("Sign in to shorten links", {
        description:
          "FreeLink requires an account so links and analytics stay private.",
      });
      router.push("/login?next=/");
      return;
    }

    if (!url.trim()) {
      setError("Paste a URL to shorten.");
      return;
    }

    startTransition(async () => {
      const response = await createLink({
        url,
        alias,
        domainId: domainId || null,
        expiresAt: expiresAt || null,
        password: password || null,
      });
      if (!response.ok) {
        setError(response.error);
        toast.error("Could not shorten link", {
          description: response.error,
        });
        return;
      }

      setResult(response);
      setUrl("");
      setAlias("");
      setDomainId("");
      setExpiresAt("");
      setPassword("");
      toast.success("Short link created");
      onCreated?.(response);
    });
  }

  return (
    <div
      className={cn(
        variant === "card" &&
          "rounded-2xl border bg-card p-4 shadow-lg shadow-primary/5 sm:p-6",
        className,
      )}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="long-url" className="sr-only">
            Long URL
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="long-url"
                name="url"
                type="text"
                inputMode="url"
                autoComplete="url"
                autoFocus={autoFocus}
                placeholder="Paste a long URL, e.g. https://example.com/very/long/path"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                disabled={isPending}
                className="h-12 pl-9 text-base"
                required
              />
            </div>
            <Button
              type="submit"
              size="lg"
              className="h-12 shrink-0 px-6"
              disabled={isPending}
            >
              {isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Sparkles />
              )}
              {isPending
                ? "Shortening…"
                : isAuthenticated
                  ? "Shorten"
                  : "Sign in to shorten"}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground">
              /
            </span>
            <Input
              id="alias"
              name="alias"
              type="text"
              placeholder="custom-alias (optional)"
              value={alias}
              onChange={(event) => setAlias(event.target.value)}
              disabled={isPending}
              maxLength={32}
              pattern="[A-Za-z0-9_-]{3,32}"
              title="3–32 letters, numbers, hyphens, or underscores"
              className="pl-7 font-mono"
              aria-describedby="alias-help"
            />
          </div>
          <p id="alias-help" className="text-xs text-muted-foreground sm:w-64">
            Leave blank and we&apos;ll generate a random 6-character code.
          </p>
        </div>

        {showAdvanced ? (
          <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
            {features?.customDomain && domains && domains.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="sf-domain" className="text-xs">
                  Domain
                </Label>
                <select
                  id="sf-domain"
                  value={domainId}
                  onChange={(event) => setDomainId(event.target.value)}
                  disabled={isPending}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">App domain</option>
                  {domains.map((domain) => (
                    <option key={domain.id} value={domain.id}>
                      {domain.hostname}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {features?.linkExpiry ? (
              <div className="space-y-1.5">
                <Label htmlFor="sf-expiry" className="text-xs">
                  Expires
                </Label>
                <Input
                  id="sf-expiry"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(event) => setExpiresAt(event.target.value)}
                  disabled={isPending}
                  className="h-9"
                />
              </div>
            ) : null}
            {features?.passwordLinks ? (
              <div className="space-y-1.5">
                <Label htmlFor="sf-password" className="text-xs">
                  Password
                </Label>
                <Input
                  id="sf-password"
                  type="text"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="optional"
                  disabled={isPending}
                  className="h-9"
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {!isAuthenticated ? (
          <p className="text-xs text-muted-foreground">
            Every link is tied to your account so analytics stay private.{" "}
            <Link
              href="/signup"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Create a free account
            </Link>
            .
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            No IP addresses stored. Analytics are aggregated and
            privacy-friendly.
          </p>
        )}
      </form>

      {result ? (
        <div className="mt-4 animate-fade-up rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Your short link is ready
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <a
              href={result.shortUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="min-w-0 flex-1 truncate font-mono text-sm font-semibold underline-offset-4 hover:underline"
              title={result.shortUrl}
            >
              {result.shortUrl}
            </a>
            <div className="flex shrink-0 items-center gap-2">
              <CopyButton value={result.shortUrl} label="Copy link" />
              <Button asChild variant="ghost" size="icon">
                <a
                  href={result.shortUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label="Open short link"
                >
                  <ArrowUpRight />
                </a>
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
