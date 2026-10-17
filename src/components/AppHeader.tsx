"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import { browserClient } from "@/lib/supabase-browser";

/** แถบหัวส้มของแอปผู้เข้าร่วม: ชื่อคณะ + ชื่องาน (ซ้าย) และเมนูบัญชี (ขวา) */
export default function AppHeader({ email }: { email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const off = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, []);

  async function signOut() {
    setBusy(true);
    await browserClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 backdrop-blur-lg"
      style={{ paddingTop: "max(12px, env(safe-area-inset-top))", background: "var(--pp-header-bg)", color: "var(--pp-header-text)", borderBottom: "1px solid var(--pp-header-line)" }}
    >
      <div className="leading-tight">
        <div className="text-[12px]" style={{ color: "var(--pp-header-sub)" }}>College of Arts, Media and Technology</div>
        <div className="text-[18px] font-extrabold">CAMT Nextopia</div>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <div ref={box} className="relative">
          <button
            onClick={() => setOpen((o) => !o)} aria-label="บัญชีของฉัน" aria-expanded={open}
            style={{ width: 40, height: 40, borderRadius: 99, display: "grid", placeItems: "center", background: "var(--pp-avatar-bg)", border: "1px solid var(--pp-avatar-line)", color: "var(--pp-avatar-text)", fontSize: 16, fontWeight: 700, textTransform: "uppercase", cursor: "pointer" }}
          >
            {email.charAt(0)}
          </button>
          {open && (
            <div className="pp-surface absolute right-0 top-full mt-2 w-64 p-2 shadow-xl" style={{ background: "var(--pp-bg)", color: "var(--pp-text)" }}>
              <p className="pp-muted truncate px-3 pb-2 pt-1.5 text-[13px]">{email}</p>
              <button onClick={signOut} disabled={busy} className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-500 active:bg-red-500/10">
                {busy ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
