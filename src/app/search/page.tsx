import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import SearchList from "@/components/SearchList";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/search");
  return (
    <Shell title="ค้นหา / เช็คอินแมนนวล" subtitle="สำหรับกรณีลืม QR หรือสแกนไม่ติด" nav={role === "admin" ? "admin" : "staff"}>
      <SearchList />
    </Shell>
  );
}
