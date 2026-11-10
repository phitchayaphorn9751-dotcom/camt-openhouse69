import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import GroupsManager from "@/components/admin/GroupsManager";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function GroupsPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/admin/groups");
  if (role !== "admin") redirect(role === "advisor" ? "/queue/desk" : role === "caller" ? "/queue/call" : "/scan");
  return (
    <>
      <PageHeader title="กลุ่มผู้ใช้" subtitle="สร้างกลุ่มเอง · คนเดียวอยู่ได้หลายกลุ่ม · ใช้แยกตอนนำเข้า รายชื่อ และรายงาน" icon="users" />
      <GroupsManager />
    </>
  );
}
