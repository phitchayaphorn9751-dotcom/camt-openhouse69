import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import DeskView from "@/components/queue/DeskView";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DeskPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/queue/desk");
  if (role === "staff" || role === "caller") redirect(role === "caller" ? "/queue/call" : "/scan");
  return (
    <>
      <PageHeader title="โต๊ะปรึกษา" subtitle="Portfolio Clinic · รุ่นพี่ประจำโต๊ะ" icon="queue" />
      <DeskView />
    </>
  );
}
