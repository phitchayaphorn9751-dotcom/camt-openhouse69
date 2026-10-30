"use client";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

const TITLES: Record<string, string> = {
  "/admin": "Dashboard", "/participants": "รายชื่อ / เช็คอิน", "/scan": "จุดเช็คอิน",
  "/admin/survey": "แบบประเมิน", "/admin/import": "นำเข้าผู้สมัคร",
  "/queue/admin": "คิว Portfolio Clinic", "/queue/call": "จุดเรียกคิว", "/queue/desk": "โต๊ะปรึกษา",
};

/** Top bar เดสก์ท็อป: breadcrumb (ชื่อหน้าตาม URL) */
export default function PanelTopBar({ role }: { role: "admin" | "staff" | "advisor" | "caller" }) {
  const title = TITLES[usePathname()] ?? "";
  return (
    <div className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-line bg-white/90 px-8 backdrop-blur lg:flex">
      <div className="flex items-center gap-2 text-[0.9375rem]">
        <Icon name="shield" size={18} className="text-brand" />
        <span className="font-semibold">{role === "admin" ? "Admin" : role === "advisor" ? "Advisor" : role === "caller" ? "Caller" : "Staff"}</span>
        <span className="text-muted">/</span>
        <span className="font-semibold text-brand">{title}</span>
      </div>
      <div className="rounded-xl border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold">CAMT Nextopia</div>
    </div>
  );
}
