import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ParticipantsTable from "@/components/admin/ParticipantsTable";
import Icon from "@/components/admin/Icon";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ParticipantsPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin/participants");
  return (
    <AdminShell
      title="รายชื่อผู้เข้าร่วม"
      subtitle="ผู้ลงทะเบียนทั้งหมดและสถานะการเข้างาน"
      icon="users"
      actions={
        <a href="/api/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-sm hover:bg-page">
          <Icon name="download" size={18} /> Export
        </a>
      }
    >
      <ParticipantsTable loginNext="/admin/participants" />
    </AdminShell>
  );
}
