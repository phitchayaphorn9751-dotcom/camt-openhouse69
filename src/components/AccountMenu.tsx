"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase-browser";

/** Top bar ของผู้เข้าร่วม: ชื่องานด้านซ้าย ปุ่มโปรไฟล์ด้านขวา (กดแล้วมีอีเมลและออกจากระบบ) */
export default function AccountMenu({ email }: { email: string }) {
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
    <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-3.5 text-white">
      <span className="text-sm font-semibold tracking-wide">CAMT Nextopia</span>
      <div ref={box} className="relative">
        <button
          onClick={() => setOpen((o) => !o)} aria-label="บัญชีของฉัน" aria-expanded={open}
          className="grid h-10 w-10 place-items-center rounded-full bg-white/25 text-base font-bold uppercase backdrop-blur active:bg-white/35"
        >
          {email.charAt(0)}
        </button>
        {open && (
          <div className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-white p-2 text-ink shadow-xl">
            <p className="truncate px-3 pb-2 pt-1.5 text-[0.8125rem] text-muted">{email}</p>
            <button
              onClick={signOut} disabled={busy}
              className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 active:bg-red-50"
            >
              {busy ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
