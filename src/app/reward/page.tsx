import { loadParticipant } from "@/lib/participant-page";
import RewardView from "@/components/views/RewardView";

export const dynamic = "force-dynamic";

export default async function RewardPage() {
  const { email, p, survey } = await loadParticipant();
  return <RewardView email={email} p={p} survey={survey} />;
}
