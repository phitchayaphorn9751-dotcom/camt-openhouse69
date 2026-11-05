"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { browserClient } from "@/lib/supabase-browser";

export function GoogleSignIn({ next = "/" }: { next?: string }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    await browserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: { prompt: "select_account" } },
    });
  }
  return (
    <button onClick={go} disabled={busy} className="btn btn-ghost w-full gap-3">
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/>
        <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/>
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
      </svg>
      {t("เข้าสู่ระบบด้วย Google")}
    </button>
  );
}

export function SignOut({ dark = false }: { dark?: boolean }) {
  const router = useRouter();
  const { t } = useLang();
  return (
    <button
      className={`mt-4 w-full text-sm font-bold underline ${dark ? "text-muted" : "text-white/90"}`}
      onClick={async () => { await browserClient().auth.signOut(); router.replace("/"); router.refresh(); }}
    >
      {t("ออกจากระบบ")}
    </button>
  );
}
