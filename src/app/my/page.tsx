import { loadParticipant } from "@/lib/participant-page";
import HomeView from "@/components/views/HomeView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { email, p, survey } = await loadParticipant();
  return <HomeView email={email} p={p} survey={survey} />;
}
