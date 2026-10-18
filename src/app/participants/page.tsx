import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import Icon from "@/components/admin/Icon";
import ParticipantsTable from "@/components/admin/ParticipantsTable";
import { getRole } from "@/lib/auth";
import { PROVINCES } from "@/lib/provinces";

export const dynamic = "force-dynamic";

/** หน้าเดียวสำหรับดูรายชื่อ ค้นหา และเช็คอินแมนนวล (สตาฟและแอดมินใช้ร่วมกัน) */
export default async function ParticipantsPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/participants");
  if (role !== "admin") redirect("/scan");
  return (
    <AdminShell
      role={role}
      title="รายชื่อ / เช็คอิน"
      icon="users"
      actions={
        role === "admin" ? (
          <a href="/api/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[0.875rem] font-semibold shadow-sm hover:bg-page">
            <Icon name="download" size={18} /> Export
          </a>
        ) : undefined
      }
    >
      <ParticipantsTable loginNext="/participants" canUndo={role === "admin"} canManage={role === "admin"} provinces={PROVINCES} />
    </AdminShell>
  );
}
