import { loadParticipant } from "@/lib/participant-page";
import SurveyView from "@/components/views/SurveyView";

export const dynamic = "force-dynamic";

export default async function SurveyPage() {
  const { email, p, survey } = await loadParticipant("/survey");
  return <SurveyView email={email} p={p} survey={survey} />;
}
