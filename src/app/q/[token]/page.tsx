import { redirect } from "next/navigation";
import ParticipantPage from "@/components/ParticipantPage";
import QueuePick from "@/components/QueuePick";
import { verifyQueueToken } from "@/lib/code";
import { getT } from "@/lib/i18n-server";
import { loadParticipant } from "@/lib/participant-page";
import { getMyQueue } from "@/lib/queue";

export const dynamic = "force-dynamic";

/** ปลายทางของ QR รับคิวหน้างาน (/q/<โทเค็น>): ล็อกอิน Google → เลือกสาขา → รับคิว → ไปหน้าตั๋ว */
export default async function QueueQrPage({ params }: { params: Promise<{ token: string }> }) {
  const [{ token }, t] = await Promise.all([params, getT()]);
  const tok = decodeURIComponent(token);
  const { email, p } = await loadParticipant(`/q/${token}`);
  const valid = verifyQueueToken(tok);
  const queue = valid && p.checkedInAt ? await getMyQueue(p.id) : null;
  // มีคิวที่ใช้งานอยู่แล้ว → กลับไปดูบัตรคิวเดิม
  if (queue?.ticket && ["waiting", "requested", "called", "serving"].includes(queue.ticket.status)) redirect("/my");
  const problem = !valid ? "invalid" : !p.checkedInAt ? "notCheckedIn" : undefined;
  return (
    <ParticipantPage email={email} p={p} title={t("รับคิว")} subtitle="Portfolio Clinic">
      <QueuePick token={tok} waiting={queue?.waiting ?? {}} closed={queue?.closed ?? []} interests={p.interests} problem={problem} />
    </ParticipantPage>
  );
}
