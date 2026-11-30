"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  Link2,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/CopyButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteLink } from "@/lib/actions/links";
import type { LinkWithClicks } from "@/lib/types";
import { cn, formatDate, formatNumber, truncateMiddle } from "@/lib/utils";

interface LinkTableProps {
  links: LinkWithClicks[];
}

type StatusFilter = "all" | "active" | "paused";

function shortUrl(code: string) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");
  const origin =
    configured ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${origin}/${code}`;
}

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
];

export function LinkTable({ links }: LinkTableProps) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<LinkWithClicks | null>(null);
  const [isDeleting, startDelete] = React.useTransition();
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<StatusFilter>("all");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return links.filter((link) => {
      if (status === "active" && !link.is_active) return false;
      if (status === "paused" && link.is_active) return false;
      if (!q) return true;
      return (
        link.code.toLowerCase().includes(q) ||
        link.destination_url.toLowerCase().includes(q)
      );
    });
  }, [links, query, status]);

  function handleDelete() {
    if (!selected) return;
    startDelete(async () => {
      const result = await deleteLink(selected.id);
      if (!result.ok) {
        toast.error("Could not delete link", { description: result.error });
        return;
      }
      toast.success("Link deleted");
      setSelected(null);
      router.refresh();
    });
  }

  if (links.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Link2 className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold">No links yet</h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Create your first short link to start tracking clicks, countries,
            and devices.
          </p>
        </div>
      </div>
    );
  }

  const hasFilters = query.trim().length > 0 || status !== "all";

  return (
    <>
      <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            inputMode="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search code or destination"
            aria-label="Search links"
            className="pl-9"
          />
        </div>
        <div
          role="tablist"
          aria-label="Filter links by status"
          className="inline-flex items-center gap-1 self-start rounded-lg bg-muted p-1 sm:self-auto"
        >
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              type="button"
              aria-selected={status === tab.value}
              onClick={() => setStatus(tab.value)}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                status === tab.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Search className="h-6 w-6 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold">No matching links</h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              No links match your search and filters.
            </p>
          </div>
          {hasFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQuery("");
                setStatus("all");
              }}
            >
              <X />
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Short code</TableHead>
              <TableHead className="hidden lg:table-cell">Destination</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
              <TableHead className="hidden md:table-cell">Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((link) => {
              const fullShortUrl = shortUrl(link.code);
              return (
                <TableRow key={link.id}>
                  <TableCell className="max-w-[160px]">
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/dashboard/links/${link.id}`}
                        className="font-mono text-sm font-semibold underline-offset-4 hover:underline"
                      >
                        /{link.code}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {link.is_active ? (
                          <Badge variant="success" className="px-1.5 py-0">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="px-1.5 py-0">
                            Paused
                          </Badge>
                        )}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden max-w-[320px] lg:table-cell">
                    <a
                      href={link.destination_url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex max-w-full items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
                      title={link.destination_url}
                    >
                      <span className="truncate">
                        {truncateMiddle(link.destination_url, 56)}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/dashboard/links/${link.id}`}
                      className="inline-flex items-center gap-1 font-medium tabular-nums underline-offset-4 hover:underline"
                    >
                      <BarChart3 className="h-3.5 w-3.5 text-muted-foreground" />
                      {formatNumber(link.clicks)}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                    {formatDate(link.created_at)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <CopyButton
                        value={fullShortUrl}
                        showLabel={false}
                        variant="ghost"
                        label="Copy"
                      />
                      <Button asChild variant="ghost" size="icon">
                        <Link
                          href={`/dashboard/links/${link.id}`}
                          aria-label={`Analytics for /${link.code}`}
                          title="View analytics"
                        >
                          <BarChart3 />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => setSelected(link)}
                        aria-label={`Delete /${link.code}`}
                        title="Delete link"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this link?</DialogTitle>
            <DialogDescription>
              <span className="font-mono font-medium text-foreground">
                /{selected?.code}
              </span>{" "}
              and all of its click analytics will be permanently deleted. This
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelected(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              Delete link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
