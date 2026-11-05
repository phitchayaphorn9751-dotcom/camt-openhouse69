import ParticipantPage from "@/components/ParticipantPage";
import QueueClaim from "@/components/QueueClaim";
import { verifyQueueToken } from "@/lib/code";
import { getT } from "@/lib/i18n-server";
import { loadParticipant } from "@/lib/participant-page";

export const dynamic = "force-dynamic";

/** ปลายทางของ QR รับคิวหน้างาน (/q/<โทเค็น>): ล็อกอิน Google → รับคิวของสาขานั้นให้ → ไปที่หน้าตั๋ว */
export default async function QueueQrPage({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, t] = await Promise.all([params, getT()]);
  const { email, p } = await loadParticipant(`/q/${token}`);
  const branch = verifyQueueToken(decodeURIComponent(token));
  return (
    <ParticipantPage email={email} p={p} title={t("รับคิว")} subtitle="Portfolio Clinic">
      <QueueClaim token={decodeURIComponent(token)} branch={branch} />
    </ParticipantPage>
  );
}
