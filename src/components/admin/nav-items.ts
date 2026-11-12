import type { NavItem } from "@/components/shell/TopBar";

export type PanelRole = "admin" | "staff" | "advisor" | "caller" | "prize";

const ALL: (NavItem & { roles: PanelRole[] })[] = [
  { href: "/admin", label: "Dashboard", short: "ภาพรวม", icon: "dashboard", roles: ["admin", "staff"] },
  { href: "/participants", label: "รายชื่อ", short: "รายชื่อ", icon: "users", roles: ["admin"] },
  { href: "/admin/groups", label: "กลุ่มผู้ใช้", short: "กลุ่ม", icon: "users", roles: ["admin"] },
  { href: "/scan", label: "เช็คอิน", short: "เช็คอิน", icon: "scan", roles: ["admin", "staff"] },
  { href: "/queue", label: "คิว Clinic", short: "คิว", icon: "queue", roles: ["admin"] },
  { href: "/queue", label: "เรียกคิว", short: "เรียกคิว", icon: "queue", roles: ["caller"] },
  { href: "/queue", label: "โต๊ะปรึกษา", short: "โต๊ะ", icon: "queue", roles: ["advisor"] },
  { href: "/prize", label: "ของรางวัล", short: "รางวัล", icon: "gift", roles: ["prize"] },
  { href: "/admin/survey", label: "แบบประเมิน", short: "ประเมิน", icon: "clipboard", roles: ["admin"] },
  { href: "/admin/prizes", label: "ของรางวัล", short: "รางวัล", icon: "gift", roles: ["admin"] },
  { href: "/admin/import", label: "นำเข้า", short: "นำเข้า", icon: "upload", roles: ["admin"] },
];

export const navFor = (role: PanelRole): NavItem[] => ALL.filter((i) => i.roles.includes(role)).map(({ roles: _r, ...i }) => { void _r; return i; });
export const ROLE_LABEL: Record<PanelRole, string> = { admin: "Admin", staff: "Staff", advisor: "Advisor", caller: "Caller", prize: "ฝ่ายของรางวัล" };
