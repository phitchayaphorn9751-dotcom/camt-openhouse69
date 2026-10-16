import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import Scanner from "@/components/Scanner";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/scan");
  return (
    <AdminShell role={role} title="จุดสแกน (Check-In)" icon="scan">
      <div className="mx-auto w-full max-w-xl">
        <Scanner />
      </div>
    </AdminShell>
  );
}
