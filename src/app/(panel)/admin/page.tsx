import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import ExportMenu from "@/components/admin/ExportMenu";
import LiveDashboard from "@/components/admin/LiveDashboard";
import { PortfolioSection, PrizeSection, RegistrationSection, Section, SectionNav } from "@/components/admin/DashSections";
import SurveyDigest from "@/components/admin/SurveyDigest";
import { getRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { listGroups } from "@/lib/groups";
import { getDashDetail } from "@/lib/dash-detail";
import { getDashboardStats } from "@/lib/stats";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/admin");
  if (role === "advisor") redirect("/queue/desk");
  if (role === "caller") redirect("/queue/call");
  if (role === "prize") redirect("/prize");

  const [stats, surveyDef, { data: surveyRows }, groups, detail] = await Promise.all([
    getDashboardStats(),
    role === "admin" ? getSurvey() : Promise.resolve(null),
    role === "admin" ? fetchAll(() => db().from("participants").select("extra").not("extra->survey", "is", null).order("id")) : Promise.resolve({ data: null }),
    role === "admin" ? listGroups() : Promise.resolve([]),
    role === "admin" ? getDashDetail() : Promise.resolve(null),
  ]);
  const surveyAnswers = (surveyRows ?? []).map((p) => (((p.extra ?? {}) as ParticipantExtra).survey?.answers ?? {}) as Record<string, unknown>);

  return (
    <>
      <PageHeader
      title="Dashboard" icon="chart"
      actions={
        role === "admin" ? (
          <ExportMenu groups={groups} />
        ) : undefined
      }
      />
      <LiveDashboard initial={stats} refreshDigest={role === "admin"} />

      {detail && (
        <>
          <SectionNav />
          <RegistrationSection s={stats} d={detail} />
          <PortfolioSection s={stats} d={detail} />
          {surveyDef && (
            <Section id="survey" no={3} title="แบบประเมิน" sub="ความพึงพอใจและข้อเสนอแนะจากผู้เข้าร่วม">
              <SurveyDigest survey={surveyDef} answers={surveyAnswers} checkedIn={stats.checkedIn} bare />
            </Section>
          )}
          <PrizeSection s={stats} d={detail} />
        </>
      )}
    </>
  );
}
