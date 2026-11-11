import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import PrizesManager from "@/components/admin/PrizesManager";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PrizesPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/admin/prizes");
  if (role !== "admin") redirect(role === "advisor" ? "/queue/desk" : role === "caller" ? "/queue/call" : "/scan");
  return (
    <>
      <PageHeader title="ของรางวัล" subtitle="ผู้เข้าร่วมกดสุ่มเองหลังเช็คอินและทำแบบประเมิน · สุ่มตามน้ำหนักโอกาสที่ตั้งไว้" icon="gift" />
      <PrizesManager />
    </>
  );
}
