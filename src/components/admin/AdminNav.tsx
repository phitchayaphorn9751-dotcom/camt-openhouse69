"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon, { type IconName } from "./Icon";

const ITEMS: { href: string; label: string; short: string; icon: IconName; adminOnly?: boolean }[] = [
  { href: "/admin", label: "Dashboard", short: "ภาพรวม", icon: "dashboard", adminOnly: true },
  { href: "/participants", label: "รายชื่อ / เช็คอิน", short: "รายชื่อ", icon: "users" },
  { href: "/scan", label: "จุดเช็คอิน (Check-In)", short: "เช็คอิน", icon: "scan" },
  { href: "/redeem", label: "แลกของรางวัล", short: "แลกรางวัล", icon: "gift" },
  { href: "/admin/survey", label: "แบบประเมิน", short: "ประเมิน", icon: "clipboard", adminOnly: true },
  { href: "/admin/import", label: "นำเข้าผู้สมัคร", short: "นำเข้า", icon: "upload", adminOnly: true },
];

/** เดสก์ท็อป: Sidebar สีขาวด้านซ้าย / มือถือ: แถบเมนูด้านล่าง (bottom bar) */
export default function AdminNav({ logo, role = "admin" }: { logo: React.ReactNode; role?: "admin" | "staff" }) {
  const pathname = usePathname();
  const router = useRouter();
  const items = ITEMS.filter((i) => role === "admin" || !i.adminOnly);
  const panel = role === "admin" ? "ADMIN PANEL" : "STAFF PANEL";
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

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
            <div className="text-[15px] font-extrabold tracking-wide text-brand">{panel}</div>
            <div className="text-[12px] text-muted">CAMT Openhouse69</div>
          </div>
        </div>
        <div className="px-5 pb-2 pt-5 text-[11px] font-semibold tracking-wider text-muted">เมนูหลัก</div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {items.map((i) => (
            <Link
              key={i.href} href={i.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition-colors ${
                isActive(i.href) ? "bg-brand text-white shadow-md shadow-orange-500/25" : "text-[#475569] hover:bg-orange-50 hover:text-brand"}`}
            >
              <Icon name={i.icon} />
              {i.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[15px] font-semibold text-red-600 hover:bg-red-50">
            <Icon name="logout" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* แถบบนแบบสั้น (มือถือ): โลโก้ + ชื่อ */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white px-4 py-3 lg:hidden">
        {logo}
        <div className="leading-tight">
          <div className="text-[14px] font-extrabold tracking-wide text-brand">{panel}</div>
          <div className="text-[11px] text-muted">CAMT Openhouse69</div>
        </div>
      </header>

      {/* Bottom bar (มือถือ/แท็บเล็ต) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(30_42_68/.06)] lg:hidden"
        aria-label="เมนูหลัก"
      >
        <div className="mx-auto flex max-w-xl">
          {items.map((i) => (
            <Link
              key={i.href} href={i.href}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${isActive(i.href) ? "text-brand" : "text-muted"}`}
            >
              <Icon name={i.icon} size={22} />
              {i.short}
            </Link>
          ))}
          <button onClick={logout} className="flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-semibold text-red-600">
            <Icon name="logout" size={22} />
            ออก
          </button>
        </div>
      </nav>
    </>
  );
}
