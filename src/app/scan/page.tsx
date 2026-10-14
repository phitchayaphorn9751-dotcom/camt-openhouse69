import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import Scanner from "@/components/Scanner";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/scan");
  return (
    <Shell title="สแกนเช็คอิน" subtitle="เล็งกล้องไปที่ QR ของผู้เข้าร่วม" nav={role === "admin" ? "admin" : "staff"}>
      <Scanner />
    </Shell>
  );
}
