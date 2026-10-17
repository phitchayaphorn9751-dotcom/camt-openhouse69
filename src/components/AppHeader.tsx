"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 text-white backdrop-blur-lg" style={{ paddingTop: "max(12px, env(safe-area-inset-top))", background: "rgba(7,11,25,.82)", borderBottom: "1px solid rgba(249,115,22,.25)" }}>
      <div className="leading-tight">
        <div className="text-[11px] tracking-wide text-slate-400">College of Arts, Media and Technology</div>
        <div className="text-[19px] font-extrabold tracking-wide" style={{ background: "linear-gradient(90deg,#fff,#fdba74 70%,#fb923c)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>CAMT Nextopia</div>
      </div>
      <div ref={box} className="relative">
        <button
          onClick={() => setOpen((o) => !o)} aria-label="บัญชีของฉัน" aria-expanded={open}
          className="grid h-10 w-10 place-items-center rounded-full border border-orange-500/40 bg-white/10 text-base font-bold uppercase text-orange-400 backdrop-blur active:bg-white/20"
        >
          {email.charAt(0)}
        </button>
        {open && (
          <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-700 bg-slate-900 p-2 text-white shadow-xl">
            <p className="truncate px-3 pb-2 pt-1.5 text-[13px] text-slate-400">{email}</p>
            <button onClick={signOut} disabled={busy} className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-400 active:bg-white/10">
              {busy ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
