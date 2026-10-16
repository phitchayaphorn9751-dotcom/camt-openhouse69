"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const ICONS = {
  dashboard: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  scan: "M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6L6 18",
} as const;

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

const ITEMS = [
  { href: "/admin", label: "ภาพรวม", icon: "dashboard" },
  { href: "/admin/participants", label: "ผู้เข้าร่วม", icon: "users" },
  { href: "/scan", label: "สแกนเช็คอิน", icon: "scan" },
  { href: "/search", label: "ค้นหา / เช็คอินแมนนวล", icon: "search" },
] as const;

/** Sidebar (เดสก์ท็อป) + แถบบนพร้อมเมนูเลื่อน (มือถือ/แท็บเล็ต) */
export default function AdminNav({ logo }: { logo: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await fetch("/api/login", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }

  const links = (
    <nav className="flex flex-1 flex-col gap-1">
      {ITEMS.map((i) => {
        const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href} href={i.href} onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition-colors ${
              active ? "bg-white text-brand shadow-sm" : "text-white/90 hover:bg-white/15"}`}
          >
            <Icon name={i.icon} />
            {i.label}
          </Link>
        );
      })}
      <button
        onClick={logout}
        className="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 text-left text-[15px] font-semibold text-white/90 hover:bg-white/15"
      >
        <Icon name="logout" />
        ออกจากระบบ
      </button>
    </nav>
  );

  const brand = (
    <div className="mb-6 flex items-center gap-3 px-1 text-white">
      {logo}
      <div className="leading-tight">
        <div className="text-[11px] opacity-85">Admin</div>
        <div className="text-base font-extrabold">CAMT Openhouse69</div>
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar เดสก์ท็อป */}
      <aside className="bg-brand-gradient sticky top-0 hidden h-dvh w-64 shrink-0 flex-col p-4 lg:flex">
        {brand}
        {links}
      </aside>

      {/* แถบบนสำหรับจอเล็ก */}
      <header className="bg-brand-gradient sticky top-0 z-30 flex items-center justify-between px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-3">
          {logo}
          <span className="text-base font-extrabold">CAMT Openhouse69</span>
        </div>
        <button onClick={() => setOpen(true)} aria-label="เปิดเมนู" className="grid h-11 w-11 place-items-center rounded-xl bg-white/20 active:bg-white/30">
          <Icon name="menu" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="bg-brand-gradient absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col p-4 shadow-2xl">
            <button onClick={() => setOpen(false)} aria-label="ปิดเมนู" className="mb-3 grid h-10 w-10 place-items-center self-end rounded-xl bg-white/20 text-white">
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
