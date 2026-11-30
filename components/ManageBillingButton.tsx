"use client";

import * as React from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

export function ManageBillingButton({ disabled }: { disabled?: boolean }) {
  const [loading, setLoading] = React.useState(false);

  async function openPortal() {
    setLoading(true);
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      toast.error("Could not open billing portal", {
        description: data.error ?? "Please try again.",
      });
    } catch {
      toast.error("Could not open billing portal", {
        description: "Network error. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="outline"
      onClick={openPortal}
      disabled={loading || disabled}
    >
      {loading ? <Loader2 className="animate-spin" /> : <ExternalLink />}
      Manage billing
    </Button>
  );
}
