import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Building2 } from "lucide-react";

import { AcceptInviteButton } from "@/components/AcceptInviteButton";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Join workspace",
  description: "Accept your FreeLink workspace invitation.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface InvitePageProps {
  params: Promise<{ token: string }>;
}

export default async function InvitePage({ params }: InvitePageProps) {
  const { token } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  const safeToken = /^[0-9a-f]{12,64}$/i.test(token) ? token : "";

  return (
    <div className="container flex min-h-[60vh] items-center justify-center py-12">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-6 p-8">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Join your team
            </h1>
            <p className="text-sm text-muted-foreground">
              You are signed in as{" "}
              <span className="font-medium text-foreground">{user.email}</span>.
              Accept the invitation to join the workspace with this account.
            </p>
          </div>

          {safeToken ? (
            <AcceptInviteButton token={safeToken} />
          ) : (
            <p className="text-center text-sm text-destructive">
              This invitation link is not valid.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
