import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import RedeemStation from "@/components/RedeemStation";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RedeemPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/redeem");
  return (
    <AdminShell
      role={role} title="แลกของรางวัล" subtitle="Reward Station" icon="gift"
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[13px] font-bold text-emerald-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
        </span>
      }
    >
      <RedeemStation />
    </AdminShell>
  );
}
