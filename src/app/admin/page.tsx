import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import Icon, { type IconName } from "@/components/admin/Icon";
import { db } from "@/lib/db";
import SurveyDigest from "@/components/admin/SurveyDigest";
import { getRole } from "@/lib/auth";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

const TZ = "Asia/Bangkok";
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
  if (!role) redirect("/login?next=/admin");

  const sb = db();
  const [total, walkin, checked, { data: recent }, surveyDef, { data: surveyRows }] = await Promise.all([
    count("participants"), count("participants", "source", "walkin"), count("checkins"),
    sb.from("checkins").select("checked_in_at, method, station, participants(name, school, source)")
      .order("checked_in_at", { ascending: false }).limit(8),
    role === "admin" ? getSurvey() : Promise.resolve(null),
    role === "admin" ? sb.from("participants").select("extra").not("extra->survey", "is", null).limit(20000) : Promise.resolve({ data: null }),
  ]);
  const surveyAnswers = (surveyRows ?? []).map((p) => (((p.extra ?? {}) as ParticipantExtra).survey?.answers ?? {}) as Record<string, unknown>);

  const pct = total ? Math.round((checked / total) * 100) : 0;
  const pending = Math.max(total - checked, 0);
  const advance = Math.max(total - walkin, 0);

  const n = (v: number) => v.toLocaleString("th-TH");
  const stats: { label: string; value: number; unit: string; hint: string; icon: IconName; box: string; text: string }[] = [
    { label: "ลงทะเบียนทั้งหมด", value: total, unit: "คน", hint: `สมัครล่วงหน้า ${n(advance)} · Walk-in ${n(walkin)}`, icon: "users", box: "border-sky-100 bg-sky-50", text: "text-sky-700" },
    { label: "เข้างานแล้ว", value: checked, unit: "คน", hint: `คิดเป็น ${pct}% ของผู้ลงทะเบียน`, icon: "check", box: "border-emerald-100 bg-emerald-50", text: "text-emerald-700" },
    { label: "ยังไม่มา", value: pending, unit: "คน", hint: "ลงทะเบียนแล้วแต่ยังไม่สแกน", icon: "clock", box: "border-orange-100 bg-orange-50", text: "text-orange-600" },
  ];

  return (
    <AdminShell
      role={role} title="Dashboard" icon="chart"
      actions={
        role === "admin" ? (
          <a href="/api/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[0.875rem] font-semibold shadow-sm hover:bg-page">
            <Icon name="download" size={18} /> Export
          </a>
        ) : undefined
      }
    >
      <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4">
        {stats.map((x) => (
          <div key={x.label} className={`relative min-w-0 overflow-hidden rounded-[14px] border p-3 sm:p-4 md:p-5 ${x.box}`}>
            <div className={`text-[0.8125rem] font-bold leading-tight sm:text-[0.875rem] ${x.text}`}>{x.label}</div>
            <div className={`mt-1 flex items-baseline gap-1 sm:gap-1.5 ${x.text}`}>
              <span className="text-2xl font-extrabold sm:text-3xl md:text-4xl">{n(x.value)}</span>
              <span className="text-[0.8125rem] font-semibold opacity-70 sm:text-[0.8125rem]">{x.unit}</span>
            </div>
            <div className={`mt-1 text-[0.8125rem] leading-snug opacity-70 sm:text-[0.8125rem] ${x.text}`}>{x.hint}</div>
            <Icon name={x.icon} size={64} className={`absolute -bottom-2 right-3 hidden opacity-[.12] sm:block ${x.text}`} />
          </div>
        ))}
      </div>

      {surveyDef && <SurveyDigest survey={surveyDef} answers={surveyAnswers} checkedIn={checked} />}

      <div>
        <section className="card p-5 md:p-6">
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
                      <div className="truncate text-[0.8125rem] text-muted">{p?.school ?? "-"}{r.station ? ` · ${r.station}` : ""}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[0.875rem] font-semibold">{timeOf(r.checked_in_at)} น.</div>
                      <div className="text-[0.8125rem] text-muted">{p?.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}{r.method === "manual" ? " · แมนนวล" : ""}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
