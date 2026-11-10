import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import ExportMenu from "@/components/admin/ExportMenu";
import ParticipantsTable from "@/components/admin/ParticipantsTable";
import { getRole } from "@/lib/auth";
import { PROVINCES } from "@/lib/provinces";
import { listGroups } from "@/lib/groups";
import { queryParticipants } from "@/lib/participants-query";

export const dynamic = "force-dynamic";

/** หน้าเดียวสำหรับดูรายชื่อ ค้นหา และเช็คอินแมนนวล (สตาฟและแอดมินใช้ร่วมกัน) */
export default async function ParticipantsPage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const role = await getRole();
  if (!role) redirect("/login?next=/participants");
  if (role !== "admin") redirect(role === "advisor" ? "/queue/desk" : role === "caller" ? "/queue/call" : "/scan");
  const sp = await searchParams;
  const [groups, initial] = await Promise.all([listGroups(), queryParticipants({ limit: 1000, wantSlots: true, group: sp.group ?? "" }).catch(() => undefined)]);
  return (
    <>
      <PageHeader
      title="รายชื่อ / เช็คอิน"
      icon="users"
      actions={
        role === "admin" ? (
          <ExportMenu groups={groups} initial={sp.group ?? ""} />
        ) : undefined
      }
      />
      <ParticipantsTable loginNext="/participants" canUndo={role === "admin"} canManage={role === "admin"} provinces={PROVINCES} groups={groups} initialGroup={sp.group ?? ""} initial={initial} />
    </>
  );
}
