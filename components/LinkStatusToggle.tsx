"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pause, Play } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setLinkActive } from "@/lib/actions/links";

interface LinkStatusToggleProps {
  linkId: string;
  code: string;
  isActive: boolean;
}

/**
 * Pauses or resumes a short link. A paused link keeps its analytics but
 * resolves to the 404 page in the Edge redirect route until it is resumed.
 */
export function LinkStatusToggle({
  linkId,
  code,
  isActive,
}: LinkStatusToggleProps) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  function handleToggle() {
    const next = !isActive;
    startTransition(async () => {
      const result = await setLinkActive(linkId, next);
      if (!result.ok) {
        toast.error("Could not update link", { description: result.error });
        return;
      }
      toast.success(next ? "Link resumed" : "Link paused", {
        description: next
          ? `/${code} is live again.`
          : `/${code} now returns 404 until you resume it.`,
      });
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleToggle}
      disabled={isPending}
      aria-label={isActive ? `Pause /${code}` : `Resume /${code}`}
    >
      {isPending ? (
        <Loader2 className="animate-spin" />
      ) : isActive ? (
        <Pause />
      ) : (
        <Play />
      )}
      {isActive ? "Pause link" : "Resume link"}
    </Button>
  );
}
