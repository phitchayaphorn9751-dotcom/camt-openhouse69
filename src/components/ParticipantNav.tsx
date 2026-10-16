"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/admin/Icon";

type Item = { href: string; label: string; icon: IconName; locked?: boolean };

/** แถบเมนูล่างของผู้เข้าร่วม: แคปซูลลอย พื้นโปร่งแสง ปุ่มที่เลือกมีพื้นส้มอ่อน */
export default function ParticipantNav({ surveyEnabled, surveyLocked, rewardLocked }: { surveyEnabled: boolean; surveyLocked: boolean; rewardLocked: boolean }) {
  const pathname = usePathname();
  const items: Item[] = [
    { href: "/my", label: "ตั๋วของฉัน", icon: "ticket" },
    ...(surveyEnabled ? [{ href: "/survey", label: "ประเมิน", icon: "clipboard" as IconName, locked: surveyLocked }] : []),
    { href: "/reward", label: "รางวัล", icon: "gift", locked: rewardLocked },
    { href: "/info", label: "ข้อมูลงาน", icon: "info" },
  ];
  return (
    <nav
      aria-label="เมนูหลัก"
      style={{ position: "fixed", left: 0, right: 0, bottom: "calc(12px + env(safe-area-inset-bottom))", zIndex: 40, display: "flex", justifyContent: "center", padding: "0 12px", pointerEvents: "none" }}
    >
      <div
        style={{
          pointerEvents: "auto", width: "100%", maxWidth: 440, display: "flex", gap: 4, padding: 8, borderRadius: 32,
          background: "rgba(255,255,255,.9)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
          border: "1px solid rgba(255,255,255,.8)", boxShadow: "0 12px 32px rgba(70,30,10,.28)",
        }}
      >
        {items.map((i) => {
          const on = pathname === i.href || pathname.endsWith(i.href);
          return (
            <Link
              key={i.href} href={i.href} aria-current={on ? "page" : undefined}
              style={{
                flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "9px 4px 8px",
                borderRadius: 26, color: on ? "#f15a24" : "#5b6785", background: on ? "#fde8df" : "transparent",
                fontSize: 12, fontWeight: on ? 800 : 600, textDecoration: "none", whiteSpace: "nowrap",
              }}
            >
              <span style={{ position: "relative", display: "inline-flex" }}>
                <Icon name={i.icon} size={26} />
                {i.locked && (
                  <span style={{ position: "absolute", top: -4, right: -9, width: 15, height: 15, borderRadius: 99, background: "#fff", color: "#64708a", display: "grid", placeItems: "center", boxShadow: "0 0 0 1px #d5dbe6" }}>
                    <Icon name="lock" size={9} />
                  </span>
                )}
              </span>
              {i.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
