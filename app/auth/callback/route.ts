import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const redirectBase =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ?? origin;

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error) {
        return NextResponse.redirect(`${redirectBase}${safeNext}`);
      }
    } catch (error) {
      console.error("Auth callback failed", error);
    }
  }

  return NextResponse.redirect(
    `${redirectBase}/login?error=${encodeURIComponent(
      "Could not verify your sign-in link. Please try again.",
    )}`,
  );
}
