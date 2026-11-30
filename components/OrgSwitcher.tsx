"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createWorkspace, switchOrg } from "@/lib/actions/org";

type OrgSummary = {
  id: string;
  name: string;
  plan: string;
  is_personal: boolean;
};

interface OrgSwitcherProps {
  orgs: OrgSummary[];
  currentOrgId: string;
}

export function OrgSwitcher({ orgs, currentOrgId }: OrgSwitcherProps) {
  const router = useRouter();
  const [pending, startSwitch] = React.useTransition();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [creating, startCreate] = React.useTransition();

  const current = orgs.find((org) => org.id === currentOrgId) ?? orgs[0];

  function handleSelect(event: React.ChangeEvent<HTMLSelectElement>) {
    const nextId = event.target.value;
    if (nextId === currentOrgId) return;
    startSwitch(async () => {
      const result = await switchOrg(nextId);
      if (!result.ok) {
        toast.error("Could not switch workspace", {
          description: result.error,
        });
        return;
      }
      router.refresh();
    });
  }

  function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    startCreate(async () => {
      const result = await createWorkspace(name);
      if (!result.ok) {
        toast.error("Could not create workspace", {
          description: result.error,
        });
        return;
      }
      toast.success("Workspace created");
      setName("");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative">
        <Building2 className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <select
          aria-label="Switch workspace"
          value={current?.id ?? currentOrgId}
          onChange={handleSelect}
          disabled={pending}
          className="h-9 max-w-[220px] cursor-pointer truncate rounded-md border border-input bg-background pl-8 pr-8 text-sm font-medium shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        >
          {orgs.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
              {org.is_personal ? "" : ` · ${org.plan}`}
            </option>
          ))}
        </select>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="icon" aria-label="New workspace">
            <Plus />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New workspace</DialogTitle>
            <DialogDescription>
              Workspaces let you and your team share links, domains, and
              analytics.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="workspace-name">Name</Label>
              <Input
                id="workspace-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Acme Inc."
                maxLength={50}
                autoFocus
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={creating}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? "Creating…" : "Create workspace"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
