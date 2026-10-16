import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ParticipantsTable from "@/components/admin/ParticipantsTable";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ParticipantsPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin/participants");
  return (
    <AdminShell
      title="ผู้เข้าร่วม"
      subtitle="รายชื่อผู้ลงทะเบียนทั้งหมดและสถานะการเข้างาน"
      actions={<a href="/api/export" className="btn btn-ghost min-h-11 px-5 text-[14px]">ส่งออก CSV</a>}
    >
      <ParticipantsTable />
    </AdminShell>
  );
}
