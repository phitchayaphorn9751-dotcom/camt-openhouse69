"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon, { type IconName } from "@/components/admin/Icon";
import { browserClient } from "@/lib/supabase-browser";
import { useLang } from "@/components/LangProvider";
import Brand from "./Brand";
import LangToggle from "./LangToggle";
import ThemeToggle from "./ThemeToggle";

export type NavItem = { href: string; label: string; short: string; icon: IconName; match?: string; exact?: boolean };

/**
 * หัวเว็บเดียวกันทั้งระบบ: ซ้าย = แบรนด์ · กลาง = เมนูแคปซูล (เดสก์ท็อป) · ขวา = สลับธีม + บัญชี
 * ใช้ทั้งหน้าน้อง (Google) และหน้าเจ้าหน้าที่/แอดมิน (PIN) ต่างกันแค่ข้อมูลบัญชีและเมนู
 */
export default function TopBar({
  items = [], who, sub, kind, brandHref,
}: { items?: NavItem[]; who: string; sub?: string; kind: "participant" | "staff"; brandHref?: string }) {
  const router = useRouter();
  const { t } = useLang();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // แตะแล้วไฮไลต์เมนูใหม่ทันที (ไม่รอหน้าโหลดเสร็จ) จนกว่า URL จะเปลี่ยนจริง
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const off = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, []);
  const current = tap && tap.from === pathname ? tap.href : pathname;
  const isActive = (i: NavItem) => (i.exact || i.href === "/admin" ? current === i.href : current.startsWith(i.match ?? i.href));

  async function signOut() {
    setBusy(true);
    if (kind === "participant") await browserClient().auth.signOut();
    else await fetch("/api/login", { method: "DELETE" });
    router.replace(kind === "participant" ? "/" : "/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 md:px-8">
        <Brand href={brandHref ?? (kind === "participant" ? "/my" : "/admin")} />
        {items.length > 0 && (
          <nav aria-label={t("เมนูหลัก")} className="mx-auto hidden items-center gap-1 lg:flex">
            {items.map((i) => {
              const on = isActive(i);
              return (
                <Link
                  key={i.href} href={i.href} prefetch onClick={() => setTap({ href: i.match ?? i.href, from: pathname })}
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-[0.9375rem] font-bold transition-colors ${on ? "border-orange-200 bg-orange-50 text-brand" : "border-transparent text-body hover:bg-surface-2 hover:text-ink"}`}
                >
                  <Icon name={i.icon} size={18} /> {i.label}
                </Link>
              );
            })}
          </nav>
        )}
        <div className={`${items.length ? "" : "ml-auto"} flex items-center gap-2.5`}>
          {kind === "participant" && <LangToggle />}
          <ThemeToggle />
          <div ref={box} className="relative">
            <button
              onClick={() => setOpen((o) => !o)} aria-label={t("บัญชีของฉัน")} aria-expanded={open}
              className="flex items-center gap-3 rounded-full py-1 pl-3 pr-1 text-left hover:bg-surface-2"
            >
              <span className="hidden max-w-48 leading-tight md:block">
                <span className="block truncate text-[0.875rem] font-bold">{who}</span>
                {sub && <span className="block truncate text-[0.75rem] text-muted">{sub}</span>}
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-brand bg-surface text-[0.9375rem] font-extrabold uppercase text-brand">{who.charAt(0)}</span>
            </button>
            {open && (
              <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-xl">
                <p className="truncate px-3 pb-2 pt-1.5 text-[0.8125rem] text-muted">{sub || who}</p>
                <button onClick={signOut} disabled={busy} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[0.875rem] font-semibold text-red-600 hover:bg-red-50">
                  <Icon name="logout" size={18} /> {busy ? t("กำลังออกจากระบบ...") : t("ออกจากระบบ")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
