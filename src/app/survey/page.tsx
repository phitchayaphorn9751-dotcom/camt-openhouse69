import { redirect } from "next/navigation";
import CenterShell from "@/components/CenterShell";
import SurveyForm from "@/components/SurveyForm";
import { getMe } from "@/lib/me";
import { getSurvey } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

export default async function SurveyPage() {
  const me = await getMe();
  if (!me) redirect("/");
  if (!me.participant) redirect("/register");
  const p = me.participant;
  const survey = await getSurvey();
  // ทำได้เมื่อ: เปิดแบบประเมินอยู่ + เช็คอินแล้ว + ยังไม่เคยส่ง
  if (!survey.enabled || !p.checkedInAt || p.surveyDone) redirect("/my");

  return (
    <CenterShell title={survey.title} subtitle={survey.description || undefined} account={{ email: me.email }} showLogo={false}>
      <SurveyForm survey={survey} />
    </CenterShell>
  );
}
