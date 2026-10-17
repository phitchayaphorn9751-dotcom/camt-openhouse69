import ParticipantPage from "@/components/ParticipantPage";
import MissionStepper from "@/components/MissionStepper";
import RewardTicket from "@/components/RewardTicket";
import TicketCard from "@/components/TicketCard";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * หน้าแรกของผู้เข้าร่วม (จัดให้พอดี 1 จอ): แถบขั้นตอน → ตั๋วใบเดียว
 * 1) ยังไม่เช็คอิน = QR  2) เช็คอินแล้ว = ป้ายสำเร็จ + ปุ่มทำแบบประเมิน  3) พร้อมรับรางวัล = ตั๋วรางวัลสีทอง-ส้ม
 */
export default function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const ready = rewardEligible(survey, checkedIn, p.surveyDone);

  return (
    <ParticipantPage email={email} p={p} survey={survey} compact>
      <div className="space-y-3">
        <MissionStepper checkedIn={checkedIn} surveyEnabled={survey.enabled} surveyDone={p.surveyDone} rewardReady={ready} />
        {ready ? (
          <RewardTicket code={p.code} name={p.name} school={p.school} />
        ) : (
          <TicketCard
            code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt}
            cta={checkedIn && survey.enabled && !p.surveyDone ? { href: "/survey", text: "กดเพื่อทำแบบประเมินรับของรางวัล" } : undefined}
          />
        )}
      </div>
    </ParticipantPage>
  );
}
