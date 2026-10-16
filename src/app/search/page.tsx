import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ParticipantsTable from "@/components/admin/ParticipantsTable";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/search");
  return (
    <AdminShell role={role} title="ค้นหา / เช็คอินแมนนวล" icon="search">
      <ParticipantsTable loginNext="/search" />
    </AdminShell>
  );
}
