"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/components/shell/TopBar";
import Icon from "./Icon";

/** เมนูแคปซูลลอยด้านล่างสำหรับมือถือ/แท็บเล็ต (เดสก์ท็อปใช้เมนูบนหัวเว็บ) */
export default function AdminNav({ items, always = false }: { items: NavItem[]; always?: boolean }) {
  const pathname = usePathname();
  // แตะแล้วไฮไลต์เมนูใหม่ทันที (ไม่รอหน้าโหลดเสร็จ) ใช้ค่านี้จนกว่า URL จะเปลี่ยนจริง
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const current = tap && tap.from === pathname ? tap.href : pathname;
  const isActive = (i: NavItem) => (i.exact || i.href === "/admin" ? current === i.href : current.startsWith(i.match ?? i.href));
  if (items.length < 2) return null;

  return (
    <div className={always ? "" : "lg:hidden"}>
      <nav
        aria-label="เมนูหลัก"
        style={{ position: "fixed", left: 0, right: 0, bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 40, display: "flex", justifyContent: "center", padding: "0 12px", pointerEvents: "none" }}
      >
        <div
          className="border border-line bg-surface/90 backdrop-blur-md"
          style={{ pointerEvents: "auto", width: "100%", maxWidth: 520, display: "flex", gap: 2, padding: 8, borderRadius: 32, boxShadow: "var(--shadow)" }}
        >
          {items.map((i) => {
            const on = isActive(i);
            return (
              <Link
                key={i.href + i.short} href={i.href} prefetch aria-current={on ? "page" : undefined} onClick={() => setTap({ href: i.match ?? i.href, from: pathname })}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 whitespace-nowrap rounded-[26px] px-0.5 pb-2 pt-2.5 text-[0.6875rem] ${on ? "bg-orange-50 font-extrabold text-brand" : "font-semibold text-muted"}`}
              >
                <Icon name={i.icon} size={24} />
                {i.short}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
