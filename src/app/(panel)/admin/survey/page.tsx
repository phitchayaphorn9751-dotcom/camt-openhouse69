import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import Icon from "@/components/admin/Icon";
import SurveyQrCard from "@/components/admin/SurveyQrCard";
import SurveyStudio from "@/components/admin/SurveyStudio";
import SurveyResponses, { type Resp } from "@/components/admin/SurveyResponses";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { getRole } from "@/lib/auth";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

export default async function AdminSurveyPage() {
  const role = await getRole();
  if (role !== "admin") redirect("/login?next=/admin/survey");

  const [survey, { data: done }] = await Promise.all([
    getSurvey(),
    fetchAll(() => db().from("participants").select("id, name, school, extra").not("extra->survey", "is", null).order("id")),
  ]);
  const rows: Resp[] = (done ?? [])
    .map((p) => {
      const sv = ((p.extra ?? {}) as ParticipantExtra).survey;
      return { id: String(p.id), name: p.name as string, school: (p.school as string | null) ?? null, at: sv?.at ?? "", answers: (sv?.answers ?? {}) as Record<string, unknown> };
    })
    .sort((a, b) => a.at.localeCompare(b.at));

  return (
    <>
      <PageHeader
      title="แบบประเมิน" icon="clipboard"
      actions={
        <a href="/api/admin/survey/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[0.875rem] font-semibold shadow-sm hover:bg-page">
          <Icon name="download" size={18} /> Export ผลประเมิน
        </a>
      }
      />
      <SurveyQrCard />
      <SurveyStudio
        initial={survey} responses={rows.length}
        results={<SurveyResponses survey={survey} rows={rows} />}
      />
    </>
  );
}
