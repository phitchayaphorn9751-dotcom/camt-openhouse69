"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { browserClient } from "@/lib/supabase-browser";

/** ปุ่มโปรไฟล์ (วงกลมขอบส้ม) กดแล้วมีอีเมลและออกจากระบบ */
export default function AccountMenu({ email }: { email: string }) {
  const router = useRouter();
  const { t } = useLang();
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
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)} aria-label={t("บัญชีของฉัน")} aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full border-2 border-brand bg-surface text-[0.9375rem] font-extrabold uppercase text-brand"
      >
        {email.charAt(0)}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-xl">
          <p className="truncate px-3 pb-2 pt-1.5 text-[0.8125rem] text-muted">{email}</p>
          <button onClick={signOut} disabled={busy} className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50">
            {busy ? t("กำลังออกจากระบบ...") : t("ออกจากระบบ")}
          </button>
        </div>
      )}
    </div>
  );
}
