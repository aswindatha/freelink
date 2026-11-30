"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Globe2,
  Loader2,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DomainRecord } from "@/lib/types";
import {
  addDomain,
  removeDomain,
  setPrimaryDomain,
  verifyDomain,
} from "@/lib/actions/domains";

interface DomainsPanelProps {
  domains: DomainRecord[];
  canManage: boolean;
}

const STATUS_LABEL: Record<DomainRecord["status"], string> = {
  pending: "Pending DNS",
  verified: "Verified",
  active: "Active",
  failed: "Failed",
};

const STATUS_TONE: Record<
  DomainRecord["status"],
  "secondary" | "success" | "destructive"
> = {
  pending: "secondary",
  verified: "success",
  active: "success",
  failed: "destructive",
};

export function DomainsPanel({ domains, canManage }: DomainsPanelProps) {
  const router = useRouter();
  const [hostname, setHostname] = React.useState("");
  const [adding, startAdd] = React.useTransition();
  const [busy, setBusy] = React.useState<string | null>(null);

  async function run(
    id: string,
    action: () => Promise<{ ok: boolean; error?: string }>,
    success: string,
  ) {
    setBusy(id);
    const result = await action();
    setBusy(null);
    if (!result.ok) {
      toast.error("Action failed", { description: result.error });
      return;
    }
    toast.success(success);
    router.refresh();
  }

  function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    startAdd(async () => {
      const result = await addDomain(hostname);
      if (!result.ok) {
        toast.error("Could not add domain", { description: result.error });
        return;
      }
      toast.success("Domain added", {
        description: "Point your DNS, then verify.",
      });
      setHostname("");
      router.refresh();
    });
  }

  return (
    <div>
      {canManage ? (
        <form
          onSubmit={handleAdd}
          className="flex flex-col gap-3 border-b bg-muted/20 p-4 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="New domain hostname"
              value={hostname}
              onChange={(event) => setHostname(event.target.value)}
              placeholder="links.acme.com"
              className="pl-9"
              disabled={adding}
              required
            />
          </div>
          <Button type="submit" disabled={adding}>
            {adding ? <Loader2 className="animate-spin" /> : <Plus />}
            Add domain
          </Button>
        </form>
      ) : null}

      {domains.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Globe2 className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold">No custom domains</h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Add a domain to serve short links like{" "}
            <span className="font-mono">links.acme.com/mycode</span>.
          </p>
        </div>
      ) : (
        <ul className="divide-y">
          {domains.map((domain) => (
            <li
              key={domain.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-mono text-sm font-semibold">
                    {domain.hostname}
                  </span>
                  <Badge variant={STATUS_TONE[domain.status]}>
                    {STATUS_LABEL[domain.status]}
                  </Badge>
                  {domain.is_primary ? (
                    <Badge variant="secondary" className="gap-1">
                      <Star className="h-3 w-3" />
                      Primary
                    </Badge>
                  ) : null}
                </div>
                {domain.status === "pending" ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Create a CNAME record for this host pointing to{" "}
                    <span className="font-mono">cname.vercel-dns.com</span> (or
                    an A record to <span className="font-mono">76.76.21.21</span>
                    ), then verify.
                  </p>
                ) : null}
              </div>

              {canManage ? (
                <div className="flex shrink-0 items-center gap-2">
                  {domain.status !== "active" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy === domain.id}
                      onClick={() =>
                        run(
                          domain.id,
                          () => verifyDomain(domain.id),
                          "Verification requested",
                        )
                      }
                    >
                      {busy === domain.id ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Check />
                      )}
                      Verify
                    </Button>
                  ) : null}
                  {!domain.is_primary && domain.status === "active" ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busy === domain.id}
                      onClick={() =>
                        run(
                          domain.id,
                          () => setPrimaryDomain(domain.id),
                          "Primary domain updated",
                        )
                      }
                    >
                      <Star />
                      Set primary
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    disabled={busy === domain.id}
                    aria-label={`Remove ${domain.hostname}`}
                    onClick={() =>
                      run(
                        domain.id,
                        () => removeDomain(domain.id),
                        "Domain removed",
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
