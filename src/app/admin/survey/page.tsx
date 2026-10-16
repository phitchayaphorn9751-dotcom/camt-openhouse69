import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import Icon from "@/components/admin/Icon";
import SurveyStudio from "@/components/admin/SurveyStudio";
import SurveyResponses, { type Resp } from "@/components/admin/SurveyResponses";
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
    sb.from("participants").select("name, school, extra").not("extra->survey", "is", null).limit(20000),
    sb.from("checkins").select("id", { count: "exact", head: true }),
    sb.from("participants").select("id", { count: "exact", head: true }).not("extra->reward", "is", null),
  ]);
  const rows: Resp[] = (done ?? [])
    .map((p) => {
      const sv = ((p.extra ?? {}) as ParticipantExtra).survey;
      return { name: p.name as string, school: (p.school as string | null) ?? null, at: sv?.at ?? "", answers: (sv?.answers ?? {}) as Record<string, unknown> };
    })
    .sort((a, b) => a.at.localeCompare(b.at));

  return (
    <AdminShell
      title="แบบประเมิน" icon="clipboard"
      actions={
        <a href="/api/admin/survey/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-sm hover:bg-page">
          <Icon name="download" size={18} /> Export ผลประเมิน
        </a>
      }
    >
      <SurveyStudio
        initial={survey} responses={rows.length}
        results={<SurveyResponses survey={survey} rows={rows} stats={{ checkedIn: checked ?? 0, redeemed: redeemed ?? 0 }} />}
      />
    </AdminShell>
  );
}
