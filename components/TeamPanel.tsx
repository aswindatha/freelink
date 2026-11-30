"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  changeMemberRole,
  createInvite,
  removeMember,
  revokeInvite,
} from "@/lib/actions/invites";
import type { OrgMember, OrgRole } from "@/lib/types";
import { formatDate } from "@/lib/utils";

type PendingInvite = {
  id: string;
  email: string;
  role: string;
  token: string;
  expires_at: string;
};

interface TeamPanelProps {
  members: OrgMember[];
  invitations: PendingInvite[];
  canManage: boolean;
  currentUserId: string | null;
  maxMembers: number;
  planName: string;
}

function inviteUrl(token: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");
  const origin =
    configured ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${origin}/invite/${token}`;
}

function CopyLinkButton({ token }: { token: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(inviteUrl(token));
        setCopied(true);
        toast.success("Invite link copied");
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check /> : <Copy />}
      Copy link
    </Button>
  );
}

export function TeamPanel({
  members,
  invitations,
  canManage,
  currentUserId,
  maxMembers,
  planName,
}: TeamPanelProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<OrgRole>("member");
  const [inviting, startInvite] = React.useTransition();
  const [busy, setBusy] = React.useState<string | null>(null);

  const seatsFull = members.length + invitations.length >= maxMembers;

  function handleInvite(event: React.FormEvent) {
    event.preventDefault();
    startInvite(async () => {
      const result = await createInvite(email, role);
      if (!result.ok) {
        toast.error("Could not invite", { description: result.error });
        return;
      }
      await navigator.clipboard.writeText(result.inviteUrl).catch(() => {});
      toast.success("Invitation created", {
        description: "Invite link copied to your clipboard.",
      });
      setEmail("");
      setRole("member");
      router.refresh();
    });
  }

  async function runAction(id: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(id);
    const result = await action();
    setBusy(null);
    if (!result.ok) {
      toast.error("Action failed", { description: result.error });
      return;
    }
    router.refresh();
  }

  return (
    <div>
      {canManage ? (
        <form
          onSubmit={handleInvite}
          className="flex flex-col gap-3 border-b bg-muted/20 p-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-2">
            <Label htmlFor="invite-email">Invite by email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="invite-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="teammate@company.com"
                className="pl-9"
                disabled={inviting || seatsFull}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite-role">Role</Label>
            <select
              id="invite-role"
              value={role}
              onChange={(event) => setRole(event.target.value as OrgRole)}
              disabled={inviting || seatsFull}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <Button type="submit" disabled={inviting || seatsFull} className="h-10">
            {inviting ? (
              <Loader2 className="animate-spin" />
            ) : (
              <UserPlus />
            )}
            Invite
          </Button>
          {seatsFull ? (
            <p className="text-xs text-muted-foreground sm:basis-full">
              Your {planName} plan is at its {maxMembers}-seat limit. Upgrade to
              invite more people.
            </p>
          ) : null}
        </form>
      ) : null}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Role</TableHead>
            <TableHead className="hidden md:table-cell">Joined</TableHead>
            {canManage ? <TableHead className="text-right">Actions</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member) => {
            const isSelf = member.user_id === currentUserId;
            const isOwner = member.role === "owner";
            return (
              <TableRow key={member.user_id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">
                      {member.email ?? "Unknown"}
                    </span>
                    {isSelf ? <Badge variant="secondary">You</Badge> : null}
                  </div>
                </TableCell>
                <TableCell>
                  {canManage && !isOwner && !isSelf ? (
                    <select
                      aria-label={`Role for ${member.email}`}
                      value={member.role}
                      disabled={busy === member.user_id}
                      onChange={(event) =>
                        runAction(member.user_id, () =>
                          changeMemberRole(
                            member.user_id,
                            event.target.value as OrgRole,
                          ),
                        )
                      }
                      className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                    </select>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm capitalize text-muted-foreground">
                      {isOwner ? (
                        <ShieldCheck className="h-4 w-4 text-primary" />
                      ) : null}
                      {member.role}
                    </span>
                  )}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                  {formatDate(member.joined_at)}
                </TableCell>
                {canManage ? (
                  <TableCell className="text-right">
                    {isOwner || isSelf ? null : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={busy === member.user_id}
                        aria-label={`Remove ${member.email}`}
                        onClick={() =>
                          runAction(member.user_id, () =>
                            removeMember(member.user_id),
                          )
                        }
                      >
                        {busy === member.user_id ? (
                          <Loader2 className="animate-spin" />
                        ) : (
                          <Trash2 />
                        )}
                      </Button>
                    )}
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {canManage && invitations.length > 0 ? (
        <div className="border-t p-4">
          <h3 className="text-sm font-semibold">Pending invitations</h3>
          <ul className="mt-3 space-y-2">
            {invitations.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{invite.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {invite.role} · expires {formatDate(invite.expires_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <CopyLinkButton token={invite.token} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                    disabled={busy === invite.id}
                    onClick={() =>
                      runAction(invite.id, () => revokeInvite(invite.id))
                    }
                  >
                    Revoke
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
