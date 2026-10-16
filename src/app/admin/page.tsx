import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import WalkinToggle from "@/components/WalkinToggle";
import Icon, { type IconName } from "@/components/admin/Icon";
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
  const [total, walkin, checked, { count: walkinChecked }, { data: s }, { data: times }, { data: recent }] = await Promise.all([
    count("participants"), count("participants", "source", "walkin"), count("checkins"),
    sb.from("checkins").select("id, participants!inner(source)", { count: "exact", head: true }).eq("participants.source", "walkin"),
    sb.from("settings").select("value").eq("key", "walkin_open").maybeSingle(),
    sb.from("checkins").select("checked_in_at").order("checked_in_at", { ascending: true }).limit(10000),
    sb.from("checkins").select("checked_in_at, method, station, participants(name, school, source)")
      .order("checked_in_at", { ascending: false }).limit(8),
  ]);

  const pct = total ? Math.round((checked / total) * 100) : 0;
  const pending = Math.max(total - checked, 0);
  const advance = Math.max(total - walkin, 0);
  const advanceChecked = Math.max(checked - (walkinChecked ?? 0), 0);

  // กราฟเช็คอินรายชั่วโมง (เวลาไทย)
  const byHour = new Map<number, number>();
  for (const t of times ?? []) byHour.set(hourOf(t.checked_in_at), (byHour.get(hourOf(t.checked_in_at)) ?? 0) + 1);
  const hours = [...byHour.keys()];
  const from = hours.length ? Math.min(...hours, 8) : 8;
  const to = hours.length ? Math.max(...hours, 17) : 17;
  const series = Array.from({ length: to - from + 1 }, (_, i) => ({ h: from + i, n: byHour.get(from + i) ?? 0 }));
  const max = Math.max(1, ...series.map((x) => x.n));

  const n = (v: number) => v.toLocaleString("th-TH");
  const stats: { label: string; value: number; unit: string; hint: string; icon: IconName; box: string; text: string }[] = [
    { label: "ลงทะเบียนทั้งหมด", value: total, unit: "คน", hint: `สมัครล่วงหน้า ${n(advance)} · Walk-in ${n(walkin)}`, icon: "users", box: "border-sky-100 bg-sky-50", text: "text-sky-700" },
    { label: "เข้างานแล้ว", value: checked, unit: "คน", hint: `คิดเป็น ${pct}% ของผู้ลงทะเบียน`, icon: "check", box: "border-emerald-100 bg-emerald-50", text: "text-emerald-700" },
    { label: "ยังไม่มา", value: pending, unit: "คน", hint: "ลงทะเบียนแล้วแต่ยังไม่สแกน", icon: "clock", box: "border-orange-100 bg-orange-50", text: "text-orange-600" },
    { label: "Walk-in", value: walkin, unit: "คน", hint: `เช็คอินแล้ว ${n(walkinChecked ?? 0)} คน`, icon: "userPlus", box: "border-violet-100 bg-violet-50", text: "text-violet-700" },
  ];

  const bars = [
    { label: "ภาพรวมการเช็คอิน", done: checked, all: total },
    { label: "สมัครล่วงหน้า", done: advanceChecked, all: advance },
    { label: "Walk-in", done: walkinChecked ?? 0, all: walkin },
  ];

  return (
    <AdminShell
      title="Dashboard" subtitle="CAMT Openhouse69 — ภาพรวมและการเช็คอิน" icon="chart"
      actions={
        <a href="/api/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-sm hover:bg-page">
          <Icon name="download" size={18} /> Export
        </a>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {stats.map((x) => (
          <div key={x.label} className={`relative overflow-hidden rounded-3xl border p-4 md:p-5 ${x.box}`}>
            <div className={`text-[14px] font-bold ${x.text}`}>{x.label}</div>
            <div className={`mt-1 flex items-baseline gap-1.5 ${x.text}`}>
              <span className="text-3xl font-extrabold md:text-4xl">{n(x.value)}</span>
              <span className="text-[13px] font-semibold opacity-70">{x.unit}</span>
            </div>
            <div className={`mt-1 text-[12px] opacity-70 ${x.text}`}>{x.hint}</div>
            <Icon name={x.icon} size={64} className={`absolute -bottom-2 right-3 opacity-[.12] ${x.text}`} />
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-6">
          <h2 className="flex items-center gap-2 font-bold"><Icon name="chart" size={18} className="text-brand" /> ความคืบหน้าการเช็คอิน</h2>
          <span className="text-[13px] text-muted">แยกตามที่มา</span>
        </div>
        <div className="space-y-5 p-5 md:p-6">
          {bars.map((b) => {
            const p = b.all ? Math.round((b.done / b.all) * 100) : 0;
            return (
              <div key={b.label}>
                <div className="mb-1.5 flex items-center justify-between text-[14px]">
                  <span className="font-semibold">{b.label}</span>
                  <span className="font-bold">{n(b.done)}/{n(b.all)} <span className="font-medium text-muted">({p}%)</span></span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-page">
                  <div className={`h-full rounded-full ${p >= 100 ? "bg-emerald-500" : "bg-brand-gradient"}`} style={{ width: `${p}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3 md:gap-5">
        <section className="rounded-3xl border border-line bg-white p-5 md:p-6 xl:col-span-2">
          <h2 className="font-bold">เช็คอินรายชั่วโมง</h2>
          <p className="text-[13px] text-muted">จำนวนคนที่เช็คอินในแต่ละชั่วโมง (เวลาไทย)</p>
          <div className="mt-5 flex h-48 items-end gap-1.5 md:gap-2.5">
            {series.map((x) => (
              <div key={x.h} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[12px] font-semibold text-muted">{x.n || ""}</span>
                <div
                  className="bg-brand-gradient w-full rounded-t-lg"
                  style={{ height: `${Math.max((x.n / max) * 100, x.n ? 4 : 1.5)}%`, opacity: x.n ? 1 : 0.25 }}
                />
                <span className="text-[11px] text-muted">{String(x.h).padStart(2, "0")}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="h-fit rounded-3xl border border-line bg-white p-5 md:p-6">
          <h2 className="mb-4 font-bold">การตั้งค่า</h2>
          <WalkinToggle initial={s?.value !== false} />
        </section>
      </div>

      <section className="rounded-3xl border border-line bg-white p-5 md:p-6">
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
    </AdminShell>
  );
}
