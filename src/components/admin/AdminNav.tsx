"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Icon, { type IconName } from "./Icon";

type Role = "admin" | "staff" | "advisor" | "caller";
type Item = { href: string; label: string; short: string; icon: IconName; roles: Role[]; match?: string };
const ITEMS: Item[] = [
  { href: "/admin", label: "Dashboard", short: "ภาพรวม", icon: "dashboard", roles: ["admin", "staff"] },
  { href: "/participants", label: "รายชื่อ / เช็คอิน", short: "รายชื่อ", icon: "users", roles: ["admin"] },
  { href: "/scan", label: "จุดเช็คอิน (Check-In)", short: "เช็คอิน", icon: "scan", roles: ["admin", "staff"] },
  { href: "/queue/admin", label: "คิว Portfolio Clinic", short: "คิว", icon: "queue", roles: ["admin"], match: "/queue" },
  { href: "/queue/call", label: "จุดเรียกคิว", short: "เรียกคิว", icon: "queue", roles: ["caller"], match: "/queue" },
  { href: "/queue/desk", label: "โต๊ะปรึกษา", short: "โต๊ะ", icon: "queue", roles: ["advisor"], match: "/queue" },
  { href: "/admin/survey", label: "แบบประเมิน", short: "ประเมิน", icon: "clipboard", roles: ["admin"] },
  { href: "/admin/import", label: "นำเข้าผู้สมัคร", short: "นำเข้า", icon: "upload", roles: ["admin"] },
];

/** เดสก์ท็อป: Sidebar สีขาวด้านซ้าย / มือถือ: แถบเมนูด้านล่าง (bottom bar) */
export default function AdminNav({ logo, role = "admin" }: { logo: React.ReactNode; role?: Role }) {
  const pathname = usePathname();
  const router = useRouter();
  const items = ITEMS.filter((i) => i.roles.includes(role));
  const panel = role === "admin" ? "ADMIN PANEL" : role === "advisor" ? "ADVISOR" : role === "caller" ? "CALLER" : "STAFF PANEL";
  const [menu, setMenu] = useState(false);
  const menuBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const off = (e: Event) => { if (menuBox.current && !menuBox.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, []);
  // แตะแล้วไฮไลต์เมนูใหม่ทันที (ไม่รอหน้าโหลดเสร็จ) ใช้ค่านี้จนกว่า URL จะเปลี่ยนจริง
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const current = tap && tap.from === pathname ? tap.href : pathname;
  const isActive = (i: Item) => (i.href === "/admin" ? current === "/admin" : current.startsWith(i.match ?? i.href));

  async function logout() {
    await fetch("/api/login", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      {/* Sidebar เดสก์ท็อป */}
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r border-line bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-line px-5 py-5">
          {logo}
          <div className="leading-tight">
            <div className="text-[0.9375rem] font-extrabold tracking-wide text-brand">{panel}</div>
            <div className="text-[0.8125rem] text-muted">CAMT Nextopia</div>
          </div>
        </div>
        <div className="px-5 pb-2 pt-5 text-[0.8125rem] font-semibold tracking-wider text-muted">เมนูหลัก</div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {items.map((i) => (
            <Link
              key={i.href} href={i.href} prefetch onClick={() => setTap({ href: i.href, from: pathname })}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[0.9375rem] font-semibold transition-colors ${
                isActive(i) ? "bg-brand text-white shadow-md shadow-orange-500/25" : "text-[#475569] hover:bg-orange-50 hover:text-brand"}`}
            >
              <Icon name={i.icon} />
              {i.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold text-red-600 hover:bg-red-50">
            <Icon name="logout" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* แถบบนแบบสั้น (มือถือ): โลโก้ + ชื่อ + เมนู 3 จุด (ออกจากระบบ) */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white px-4 py-2.5 lg:hidden">
        {logo}
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[0.8125rem] font-extrabold tracking-wide text-brand">{panel}</div>
          <div className="text-[0.8125rem] text-muted">CAMT Nextopia</div>
        </div>
        <div ref={menuBox} className="relative">
          <button
            onClick={() => setMenu((o) => !o)} aria-label="เมนู" aria-expanded={menu}
            className="grid h-10 w-10 place-items-center rounded-full text-[#475569] active:bg-slate-100"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
          </button>
          {menu && (
            <div className="absolute right-0 top-full z-40 mt-1 w-52 overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-xl">
              <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[0.875rem] font-semibold text-red-600 active:bg-red-50">
                <Icon name="logout" size={18} /> ออกจากระบบ
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Bottom bar (มือถือ/แท็บเล็ต): แคปซูลลอยเหมือนฝั่งผู้เข้าร่วม */}
      <div className="lg:hidden">
        <nav
          aria-label="เมนูหลัก"
          style={{ position: "fixed", left: 0, right: 0, bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 40, display: "flex", justifyContent: "center", padding: "0 12px", pointerEvents: "none" }}
        >
          <div
            style={{
              pointerEvents: "auto", width: "100%", maxWidth: 480, display: "flex", gap: 2, padding: 8, borderRadius: 32,
              background: "rgba(255,255,255,.9)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
              border: "1px solid rgba(255,255,255,.8)", boxShadow: "0 12px 32px rgba(70,30,10,.28)",
            }}
          >
            {items.map((i) => {
              const on = isActive(i);
              return (
                <Link
                  key={i.href} href={i.href} prefetch aria-current={on ? "page" : undefined} onClick={() => setTap({ href: i.href, from: pathname })}
                  style={{
                    flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "9px 2px 8px",
                    borderRadius: 26, color: on ? "#f15a24" : "#5b6785", background: on ? "#fde8df" : "transparent",
                    fontSize: 11, fontWeight: on ? 800 : 600, textDecoration: "none", whiteSpace: "nowrap",
                  }}
                >
                  <Icon name={i.icon} size={24} />
                  {i.short}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}
