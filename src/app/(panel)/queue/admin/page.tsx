import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import QueueAdmin from "@/components/queue/QueueAdmin";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function QueueAdminPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/queue/admin");
  if (role !== "admin") redirect(role === "advisor" ? "/queue/desk" : role === "caller" ? "/queue/call" : "/scan");
  return (
    <>
      <PageHeader title="คิว Portfolio Clinic" subtitle="ภาพรวม ตั้งค่าโต๊ะ และส่งออกข้อมูล" icon="queue" />
      <QueueAdmin />
    </>
  );
}
