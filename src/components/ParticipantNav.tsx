"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/admin/Icon";

const TABS: { href: string; label: string; icon: IconName; match: string[] }[] = [
  { href: "/my", label: "บัตรผ่าน", icon: "ticket", match: ["/my", "/survey", "/reward"] },
  { href: "/info", label: "ข้อมูลงาน", icon: "info", match: ["/info"] },
];

/** แถบเมนูล่างของผู้เข้าร่วม: 2 แท็บ (บัตรผ่าน / ข้อมูลงาน) แคปซูลลอยสีขาว */
export default function ParticipantNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="เมนูหลัก"
      style={{ position: "fixed", left: 0, right: 0, bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 40, display: "flex", justifyContent: "center", padding: "0 16px", pointerEvents: "none" }}
    >
      <div style={{ pointerEvents: "auto", width: "100%", maxWidth: 320, display: "flex", gap: 4, padding: 6, borderRadius: 30, background: "rgba(255,255,255,.96)", boxShadow: "0 12px 32px rgba(80,30,0,.35)" }}>
        {TABS.map((t) => {
          const on = t.match.some((m) => pathname === m || pathname.startsWith(m + "/"));
          return (
            <Link
              key={t.href} href={t.href} aria-current={on ? "page" : undefined}
              style={{
                flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px 8px", borderRadius: 24,
                color: on ? "#fff" : "#5b6785", background: on ? "linear-gradient(135deg,#f15a24,#f59e0b)" : "transparent",
                fontSize: 14, fontWeight: on ? 800 : 600, textDecoration: "none", whiteSpace: "nowrap",
              }}
            >
              <Icon name={t.icon} size={20} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
