"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteLink } from "@/lib/actions/links";

export function DeleteLinkButton({
  linkId,
  code,
}: {
  linkId: string;
  code: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [isDeleting, startDelete] = React.useTransition();

  function handleDelete() {
    startDelete(async () => {
      const result = await deleteLink(linkId);
      if (!result.ok) {
        toast.error("Could not delete link", { description: result.error });
        return;
      }
      toast.success("Link deleted");
      setOpen(false);
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setOpen(true)}
      >
        <Trash2 />
        Delete
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this link?</DialogTitle>
            <DialogDescription>
              <span className="font-mono font-medium text-foreground">
                /{code}
              </span>{" "}
              and its analytics will be permanently deleted. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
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
              {isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Delete link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
