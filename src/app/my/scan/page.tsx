import ParticipantPage from "@/components/ParticipantPage";
import ScanView from "@/components/ScanView";
import { loadParticipant } from "@/lib/participant-page";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  const { email, p } = await loadParticipant("/my/scan");
  return (
    <ParticipantPage email={email} p={p} title="สแกน" subtitle="รับคิวปรึกษาพอร์ต หรือทำแบบประเมิน">
      <ScanView />
    </ParticipantPage>
  );
}
