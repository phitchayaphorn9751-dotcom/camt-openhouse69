import { redirect } from "next/navigation";
import { PageHeader } from "@/components/admin/AdminShell";
import Icon from "@/components/admin/Icon";
import LiveDashboard from "@/components/admin/LiveDashboard";
import SurveyDigest from "@/components/admin/SurveyDigest";
import { getRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getDashboardStats } from "@/lib/stats";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const role = await getRole();
  if (!role) redirect("/login?next=/admin");
  if (role === "advisor") redirect("/queue/desk");
  if (role === "caller") redirect("/queue/call");

  const [stats, surveyDef, { data: surveyRows }] = await Promise.all([
    getDashboardStats(),
    role === "admin" ? getSurvey() : Promise.resolve(null),
    role === "admin" ? db().from("participants").select("extra").not("extra->survey", "is", null).limit(20000) : Promise.resolve({ data: null }),
  ]);
  const surveyAnswers = (surveyRows ?? []).map((p) => (((p.extra ?? {}) as ParticipantExtra).survey?.answers ?? {}) as Record<string, unknown>);

  return (
    <>
      <PageHeader
      title="Dashboard" icon="chart"
      actions={
        role === "admin" ? (
          <a href="/api/export" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[0.875rem] font-semibold shadow-sm hover:bg-page">
            <Icon name="download" size={18} /> Export
          </a>
        ) : undefined
      }
      />
      <LiveDashboard initial={stats} refreshDigest={role === "admin"} />

      {surveyDef && <SurveyDigest survey={surveyDef} answers={surveyAnswers} checkedIn={stats.checkedIn} />}
    </>
  );
}
