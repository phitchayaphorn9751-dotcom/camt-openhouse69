import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import ImportWizard from "@/components/admin/ImportWizard";
import EmailCenter from "@/components/admin/EmailCenter";
import { getRole } from "@/lib/auth";
import { listGroups } from "@/lib/groups";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin/import");
  const groups = await listGroups();
  return (
    <>
      <PageHeader title="นำเข้าผู้สมัคร" subtitle="นำรายชื่อจาก Google Form เข้าระบบ" icon="upload" />
      <ImportWizard />
      <EmailCenter groups={groups} />
    </>
  );
}
