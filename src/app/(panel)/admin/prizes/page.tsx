import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import PrizeHelpDesk from "@/components/admin/PrizeHelpDesk";
import PrizesManager from "@/components/admin/PrizesManager";
import { getRole, homeOf } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PrizesPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/admin/prizes");
  if (role !== "admin") redirect(homeOf(role));
  return (
    <>
      <PageHeader title="ของรางวัล" subtitle="ผู้เข้าร่วมกดสุ่มเองหลังเช็คอินและทำแบบประเมิน · สุ่มตามน้ำหนักโอกาสที่ตั้งไว้" icon="gift" />
      <PrizeHelpDesk />
      <PrizesManager />
    </>
  );
}
