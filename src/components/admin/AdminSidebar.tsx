"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Brand from "@/components/shell/Brand";
import type { NavItem } from "@/components/shell/TopBar";
import ThemeToggle from "@/components/shell/ThemeToggle";
import Icon from "./Icon";

/** เมนูด้านข้างของเจ้าหน้าที่/แอดมิน (เดสก์ท็อป): แบรนด์ → เมนู → สลับธีม + บัญชี + ออกจากระบบ */
export default function AdminSidebar({ items, who, sub }: { items: NavItem[]; who: string; sub: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // แตะแล้วไฮไลต์เมนูใหม่ทันที ไม่รอหน้าโหลดเสร็จ
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const current = tap && tap.from === pathname ? tap.href : pathname;
  const isActive = (i: NavItem) => (i.exact || i.href === "/admin" ? current === i.href : current.startsWith(i.match ?? i.href));

  async function logout() {
    setBusy(true);
    await fetch("/api/login", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface/80 backdrop-blur-md lg:flex">
      <div className="px-5 pb-4 pt-5"><Brand href="/admin" /></div>
      <div className="px-5 pb-2 pt-3 text-[0.75rem] font-bold uppercase tracking-[.18em] text-muted">เมนู</div>
      <nav aria-label="เมนูหลัก" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
        {items.map((i) => {
          const on = isActive(i);
          return (
            <Link
              key={i.href + i.label} href={i.href} prefetch aria-current={on ? "page" : undefined}
              onClick={() => setTap({ href: i.match ?? i.href, from: pathname })}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-[0.9375rem] font-bold transition-colors ${on ? "border-orange-200 bg-orange-50 text-brand" : "border-transparent text-body hover:bg-surface-2 hover:text-ink"}`}
            >
              <Icon name={i.icon} size={20} /> {i.label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-2 border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-brand bg-surface text-[0.9375rem] font-extrabold uppercase text-brand">{who.charAt(0)}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[0.875rem] font-bold">{who}</span>
            <span className="block truncate text-[0.75rem] text-muted">{sub}</span>
          </span>
          <ThemeToggle />
        </div>
        <button onClick={logout} disabled={busy} className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-[0.875rem] font-semibold text-red-600 hover:bg-red-50">
          <Icon name="logout" size={18} /> {busy ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
        </button>
      </div>
    </aside>
  );
}
