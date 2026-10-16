import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import Icon from "@/components/admin/Icon";
import SurveyBuilder from "@/components/admin/SurveyBuilder";
import SurveyResults from "@/components/admin/SurveyResults";
import { db } from "@/lib/db";
import { getRole } from "@/lib/auth";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

export default async function AdminSurveyPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin/survey");

  const sb = db();
  const survey = await getSurvey();
  const [{ data: done }, { count: checked }, { count: redeemed }] = await Promise.all([
    sb.from("participants").select("extra").not("extra->survey", "is", null).limit(20000),
    sb.from("checkins").select("id", { count: "exact", head: true }),
    sb.from("participants").select("id", { count: "exact", head: true }).not("extra->reward", "is", null),
  ]);
  const rows = (done ?? []).map((p) => ({ answers: ((p.extra ?? {}) as ParticipantExtra).survey?.answers ?? {} }));
  const n = (v: number | null) => (v ?? 0).toLocaleString("th-TH");

  return (
    <AdminShell
      title="แบบประเมิน" icon="clipboard"
      actions={
        <a href="/api/admin/survey/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-sm hover:bg-page">
          <Icon name="download" size={18} /> Export ผลประเมิน
        </a>
      }
    >
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <div className="grid grid-cols-3 gap-3">
          {[["ทำแบบประเมินแล้ว", rows.length], ["เช็คอินแล้ว", checked], ["แลกของรางวัลแล้ว", redeemed]].map(([label, v]) => (
            <div key={label as string} className="card p-4">
              <div className="text-[13px] text-muted">{label}</div>
              <div className="mt-1 text-3xl font-extrabold">{n(v as number | null)}</div>
            </div>
          ))}
        </div>

        <div>
          <h2 className="mb-3 text-lg font-extrabold">ตั้งค่าแบบประเมิน</h2>
          <SurveyBuilder initial={survey} />
        </div>

        <div>
          <h2 className="mb-3 text-lg font-extrabold">ผลการประเมิน</h2>
          <SurveyResults survey={survey} rows={rows} />
        </div>
      </div>
    </AdminShell>
  );
}
