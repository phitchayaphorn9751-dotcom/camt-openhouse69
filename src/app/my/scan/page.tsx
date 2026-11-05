import ParticipantPage from "@/components/ParticipantPage";
import ScanView from "@/components/ScanView";
import { getT } from "@/lib/i18n-server";
import { loadParticipant } from "@/lib/participant-page";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  const [{ email, p }, t] = await Promise.all([loadParticipant("/my/scan"), getT()]);
  return (
    <ParticipantPage email={email} p={p} title={t("สแกน")} subtitle={t("รับคิวปรึกษาพอร์ต หรือทำแบบประเมิน")}>
      <ScanView />
    </ParticipantPage>
  );
}
