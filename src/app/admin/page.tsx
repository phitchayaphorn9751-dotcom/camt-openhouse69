import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import WalkinToggle from "@/components/WalkinToggle";
import { db } from "@/lib/db";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function count(table: "participants" | "checkins", col?: string, val?: string) {
  let q = db().from(table).select("id", { count: "exact", head: true });
  if (col && val) q = q.eq(col, val);
  const { count } = await q;
  return count ?? 0;
}

export default async function AdminPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin");

  const [total, walkin, checked, { data: s }] = await Promise.all([
    count("participants"), count("participants", "source", "walkin"), count("checkins"),
    db().from("settings").select("value").eq("key", "walkin_open").maybeSingle(),
  ]);
  const stats = [
    ["ลงทะเบียนทั้งหมด", total], ["เข้างานแล้ว", checked],
    ["ยังไม่มา", Math.max(total - checked, 0)], ["Walk-in", walkin],
  ];

  return (
    <Shell title="ภาพรวมงาน" subtitle="ตัวเลขอัปเดตเมื่อรีเฟรชหน้า" nav="admin">
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([label, n]) => (
          <div key={label as string} className="card p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="mt-1 text-4xl font-extrabold">{n}</div>
          </div>
        ))}
      </div>
      <div className="card mt-3 space-y-3 p-4">
        <div className="text-sm font-bold">การลงทะเบียนหน้างาน</div>
        <WalkinToggle initial={s?.value !== false} />
      </div>
    </Shell>
  );
}
