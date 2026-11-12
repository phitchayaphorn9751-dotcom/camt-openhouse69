import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import PrizeStockView from "@/components/admin/PrizeStockView";
import { getRole, homeOf } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** หน้าของฝ่ายของรางวัล: ดูรายการของรางวัลและจำนวนคงเหลือ (อ่านอย่างเดียว) */
export default async function PrizeDeskPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/prize");
  if (role !== "prize" && role !== "admin") redirect(homeOf(role));
  return (
    <>
      <PageHeader title="ของรางวัล" subtitle="ดูจำนวนคงเหลือของแต่ละรายการ · อัปเดตอัตโนมัติ" icon="gift" />
      <PrizeStockView />
    </>
  );
}
