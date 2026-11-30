"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { ShortenForm } from "@/components/ShortenForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function CreateLinkButton({
  domains,
  features,
}: {
  domains?: { id: string; hostname: string }[];
  features?: {
    customDomain: boolean;
    linkExpiry: boolean;
    passwordLinks: boolean;
    api: boolean;
  };
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Create link
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a short link</DialogTitle>
          <DialogDescription>
            Paste a destination and optionally pick your own alias.
          </DialogDescription>
        </DialogHeader>
        <ShortenForm
          isAuthenticated
          variant="plain"
          autoFocus
          domains={domains}
          features={features}
          onCreated={() => router.refresh()}
        />
      </DialogContent>
    </Dialog>
  );
}
