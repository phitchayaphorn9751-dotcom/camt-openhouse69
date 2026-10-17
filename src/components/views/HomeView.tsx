import QRCode from "qrcode";
import MissionStepper from "@/components/MissionStepper";
import ParticipantPage from "@/components/ParticipantPage";
import RewardTicket from "@/components/RewardTicket";
import SurveyCard from "@/components/SurveyCard";
import TicketCard from "@/components/TicketCard";
import { qrPayload } from "@/lib/code";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * หน้าแรก = กองการ์ดเรียงต่อกันตามขั้นตอน (Progressive Card Stack)
 * แถบขั้นตอน → ตั๋วเช็คอิน → การ์ดแบบประเมิน (เมื่อเช็คอินแล้ว) → ตั๋วแลกของรางวัล (เมื่อประเมินเสร็จ)
 */
export default async function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const ready = rewardEligible(survey, checkedIn, p.surveyDone);
  const rewardQr = ready ? await QRCode.toDataURL(qrPayload(p.code), { margin: 1, width: 560, errorCorrectionLevel: "M" }) : "";

  return (
    <ParticipantPage email={email} p={p}>
      <div className="space-y-4">
        <MissionStepper checkedIn={checkedIn} surveyEnabled={survey.enabled} surveyDone={p.surveyDone} rewardReady={ready} />
        <TicketCard code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt} hideQr={ready} />
        {checkedIn && survey.enabled && <SurveyCard done={p.surveyDone} description={survey.description || undefined} />}
        {ready && <RewardTicket code={p.code} name={p.name} school={p.school} qr={rewardQr} />}
      </div>
    </ParticipantPage>
  );
}
