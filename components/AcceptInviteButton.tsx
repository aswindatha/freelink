"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailWarning } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/lib/actions/invites";

export function AcceptInviteButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function handleAccept() {
    setError(null);
    start(async () => {
      const result = await acceptInvitation(token);
      if (!result.ok) {
        setError(result.error);
        toast.error("Could not accept invitation", {
          description: result.error,
        });
        return;
      }
      toast.success("Welcome to the workspace");
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <MailWarning className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}
      <Button onClick={handleAccept} disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" /> : null}
        Accept invitation
      </Button>
    </div>
  );
}
