import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import CallView from "@/components/queue/CallView";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CallPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/queue/call");
  if (role === "advisor") redirect("/queue/desk");
  if (role === "staff") redirect("/scan");
  return (
    <>
      <PageHeader title="จุดเรียกคิว" subtitle="Portfolio Clinic · ประกาศเรียกคิวหน้าห้อง" icon="queue" />
      <CallView />
    </>
  );
}
