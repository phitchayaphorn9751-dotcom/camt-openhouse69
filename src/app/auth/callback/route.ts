import { NextResponse } from "next/server";
import { authClient } from "@/lib/supabase-server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/";
  const dest = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  let reason = url.searchParams.get("error_description") || url.searchParams.get("error") || "no_code";
  if (code) {
    const supabase = await authClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(dest, url.origin));
    reason = error.message;
  }
  return NextResponse.redirect(new URL(`/?error=login&reason=${encodeURIComponent(reason.slice(0, 120))}`, url.origin));
}
