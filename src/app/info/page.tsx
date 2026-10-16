import { loadParticipant } from "@/lib/participant-page";
import InfoView from "@/components/views/InfoView";

export const dynamic = "force-dynamic";

export default async function InfoPage() {
  const { email, p, survey } = await loadParticipant();
  return <InfoView email={email} p={p} survey={survey} />;
}
