"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import Icon, { type IconName } from "./Icon";

const ITEMS: { href: string; label: string; icon: IconName; adminOnly?: boolean }[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", adminOnly: true },
  { href: "/admin/participants", label: "รายชื่อผู้เข้าร่วม", icon: "users", adminOnly: true },
  { href: "/scan", label: "จุดสแกน (Check-In)", icon: "scan" },
  { href: "/search", label: "ค้นหา / เช็คอินแมนนวล", icon: "search" },
];

/** Sidebar สีขาว (เดสก์ท็อป) + แถบบนพร้อมเมนูเลื่อน (มือถือ/แท็บเล็ต) */
export default function AdminNav({ logo, role = "admin" }: { logo: React.ReactNode; role?: "admin" | "staff" }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const items = ITEMS.filter((i) => role === "admin" || !i.adminOnly);
  const panel = role === "admin" ? "ADMIN PANEL" : "STAFF PANEL";

  async function logout() {
    await fetch("/api/login", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }

  const brand = (
    <div className="flex items-center gap-3 border-b border-line px-5 py-5">
      {logo}
      <div className="leading-tight">
        <div className="text-[15px] font-extrabold tracking-wide text-brand">{panel}</div>
        <div className="text-[12px] text-muted">CAMT Openhouse69</div>
      </div>
    </div>
  );

  const links = (
    <>
      <div className="px-5 pb-2 pt-5 text-[11px] font-semibold tracking-wider text-muted">เมนูหลัก</div>
      <nav className="flex flex-1 flex-col gap-1 px-3">
        {items.map((i) => {
          const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
          return (
            <Link
              key={i.href} href={i.href} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-colors ${
                active ? "bg-brand text-white shadow-md shadow-orange-500/25" : "text-[#475569] hover:bg-orange-50 hover:text-brand"}`}
            >
              <Icon name={i.icon} />
              {i.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-line p-3">
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-semibold text-red-600 hover:bg-red-50"
        >
          <Icon name="logout" />
          ออกจากระบบ
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Sidebar เดสก์ท็อป */}
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r border-line bg-white lg:flex">
        {brand}
        {links}
      </aside>

      {/* แถบบนสำหรับจอเล็ก */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-3">
          {logo}
          <div className="leading-tight">
            <div className="text-[14px] font-extrabold tracking-wide text-brand">{panel}</div>
            <div className="text-[11px] text-muted">CAMT Openhouse69</div>
          </div>
        </div>
        <button onClick={() => setOpen(true)} aria-label="เปิดเมนู" className="grid h-11 w-11 place-items-center rounded-xl border border-line text-ink active:bg-page">
          <Icon name="menu" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-2xl">
            <button onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-page">
              <Icon name="close" />
            </button>
            {brand}
            {links}
          </aside>
        </div>
      )}
    </>
  );
}
