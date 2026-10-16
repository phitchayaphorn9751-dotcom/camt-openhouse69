import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import WalkinToggle from "@/components/WalkinToggle";
import { db } from "@/lib/db";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const TZ = "Asia/Bangkok";
const hourOf = (iso: string) => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: TZ }).format(new Date(iso)));
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

async function count(table: "participants" | "checkins", col?: string, val?: string) {
  let q = db().from(table).select("id", { count: "exact", head: true });
  if (col && val) q = q.eq(col, val);
  const { count } = await q;
  return count ?? 0;
}

type Recent = { checked_in_at: string; method: string; station: string | null; participants: { name: string; school: string | null; source: string } | { name: string; school: string | null; source: string }[] | null };

export default async function AdminPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin");

  const sb = db();
  const [total, walkin, checked, { data: s }, { data: times }, { data: recent }] = await Promise.all([
    count("participants"), count("participants", "source", "walkin"), count("checkins"),
    sb.from("settings").select("value").eq("key", "walkin_open").maybeSingle(),
    sb.from("checkins").select("checked_in_at").order("checked_in_at", { ascending: true }).limit(10000),
    sb.from("checkins").select("checked_in_at, method, station, participants(name, school, source)")
      .order("checked_in_at", { ascending: false }).limit(8),
  ]);

  const pct = total ? Math.round((checked / total) * 100) : 0;
  const pending = Math.max(total - checked, 0);
  const advance = Math.max(total - walkin, 0);

  // กราฟเช็คอินรายชั่วโมง (เวลาไทย)
  const byHour = new Map<number, number>();
  for (const t of times ?? []) byHour.set(hourOf(t.checked_in_at), (byHour.get(hourOf(t.checked_in_at)) ?? 0) + 1);
  const hours = [...byHour.keys()];
  const from = hours.length ? Math.min(...hours, 8) : 8;
  const to = hours.length ? Math.max(...hours, 17) : 17;
  const series = Array.from({ length: to - from + 1 }, (_, i) => ({ h: from + i, n: byHour.get(from + i) ?? 0 }));
  const max = Math.max(1, ...series.map((x) => x.n));

  const stats = [
    { label: "ลงทะเบียนทั้งหมด", value: total, tone: "text-ink" },
    { label: "เข้างานแล้ว", value: checked, tone: "text-green-600" },
    { label: "ยังไม่มา", value: pending, tone: "text-brand" },
    { label: "Walk-in", value: walkin, tone: "text-ink" },
  ];

  return (
    <AdminShell title="ภาพรวมงาน" subtitle="ตัวเลขอัปเดตเมื่อรีเฟรชหน้า">
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {stats.map((x) => (
          <div key={x.label} className="card p-4 md:p-5">
            <div className="text-[13px] text-muted">{x.label}</div>
            <div className={`mt-1 text-3xl font-extrabold md:text-4xl ${x.tone}`}>{x.value.toLocaleString("th-TH")}</div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-bold">เช็คอินรายชั่วโมง</h2>
          <p className="text-[13px] text-muted">จำนวนคนที่เช็คอินในแต่ละชั่วโมง (เวลาไทย)</p>
          <div className="mt-5 flex h-48 items-end gap-1.5 md:gap-2.5">
            {series.map((x) => (
              <div key={x.h} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[12px] font-semibold text-muted">{x.n || ""}</span>
                <div
                  className="w-full rounded-t-lg bg-brand-gradient"
                  style={{ height: `${Math.max((x.n / max) * 100, x.n ? 4 : 1.5)}%`, opacity: x.n ? 1 : 0.25 }}
                />
                <span className="text-[11px] text-muted">{String(x.h).padStart(2, "0")}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-bold">ความคืบหน้า</h2>
          <div className="mt-3 flex items-end justify-between">
            <span className="text-4xl font-extrabold">{pct}%</span>
            <span className="text-[13px] text-muted">{checked.toLocaleString("th-TH")} / {total.toLocaleString("th-TH")} คน</span>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-page">
            <div className="bg-brand-gradient h-full rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <h3 className="mt-6 text-[13px] font-semibold text-muted">แหล่งที่มาของผู้ลงทะเบียน</h3>
          <div className="mt-2 space-y-2 text-[14px]">
            <div className="flex justify-between"><span>สมัครล่วงหน้า</span><b>{advance.toLocaleString("th-TH")}</b></div>
            <div className="flex justify-between"><span>Walk-in</span><b>{walkin.toLocaleString("th-TH")}</b></div>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-bold">เช็คอินล่าสุด</h2>
          {(recent ?? []).length === 0 ? (
            <p className="py-8 text-center text-muted">ยังไม่มีผู้เช็คอิน</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {(recent as Recent[]).map((r, i) => {
                const p = Array.isArray(r.participants) ? r.participants[0] : r.participants;
                return (
                  <li key={i} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{p?.name ?? "-"}</div>
                      <div className="truncate text-[13px] text-muted">{p?.school ?? "-"}{r.station ? ` · ${r.station}` : ""}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[14px] font-semibold">{timeOf(r.checked_in_at)} น.</div>
                      <div className="text-[12px] text-muted">{p?.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}{r.method === "manual" ? " · แมนนวล" : ""}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card h-fit p-5">
          <h2 className="mb-4 font-bold">การตั้งค่า</h2>
          <WalkinToggle initial={s?.value !== false} />
        </section>
      </div>
    </AdminShell>
  );
}
