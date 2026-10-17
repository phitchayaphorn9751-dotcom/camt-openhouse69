"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase-browser";

/** หัวแอปผู้เข้าร่วมบนพื้นส้ม: ชื่องาน (ซ้าย) และเมนูบัญชี (ขวา) */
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
    <header className="relative z-30 flex items-center justify-between px-4 py-3 text-white" style={{ paddingTop: "max(14px, env(safe-area-inset-top))" }}>
      <Link href="/my" className="leading-tight">
        <div className="text-[12px] opacity-90">College of Arts, Media and Technology</div>
        <div className="text-[19px] font-extrabold">CAMT Nextopia</div>
      </Link>
      <div ref={box} className="relative">
        <button
          onClick={() => setOpen((o) => !o)} aria-label="บัญชีของฉัน" aria-expanded={open}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/25 text-base font-bold uppercase text-white active:bg-white/35"
        >
          {email.charAt(0)}
        </button>
        {open && (
          <div className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-white p-2 text-ink shadow-xl">
            <p className="truncate px-3 pb-2 pt-1.5 text-[13px] text-muted">{email}</p>
            <Link href="/info" className="block rounded-xl px-3 py-2.5 text-sm font-semibold active:bg-orange-50">ข้อมูลงาน / โปสเตอร์</Link>
            <button onClick={signOut} disabled={busy} className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 active:bg-red-50">
              {busy ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
