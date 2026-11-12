import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import CheckInStation from "@/components/CheckInStation";
import SlotRoster from "@/components/SlotRoster";
import { getRole } from "@/lib/auth";
import { todayHistory } from "@/lib/checkin-history";
import { listGroups } from "@/lib/groups";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/scan");
  if (role === "advisor") redirect("/queue/desk");
  if (role === "caller") redirect("/queue/call");
  if (role === "prize") redirect("/prize");
  const [initial, groups] = await Promise.all([todayHistory(20).catch(() => undefined), listGroups()]);
  return (
    <>
      <PageHeader
      title="จุดเช็คอิน" subtitle="Check-In Station" icon="scan"
      actions={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[0.8125rem] font-bold text-emerald-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
        </span>
      }
      />
      <CheckInStation initial={initial} groups={groups} />
      <SlotRoster />
    </>
  );
}
