import MissionStepper from "@/components/MissionStepper";
import ParticipantPage from "@/components/ParticipantPage";
import RewardTicket from "@/components/RewardTicket";
import TicketCard from "@/components/TicketCard";
import WelcomeCard from "@/components/WelcomeCard";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * แท็บ "บัตรผ่าน": 1 สถานะ = 1 การกระทำหลัก
 * 1) ยังไม่เช็คอิน = ตั๋ว+QR  2) เช็คอินแล้วยังไม่ประเมิน = ต้อนรับ+ปุ่มทำแบบประเมิน  3) พร้อมรับของ = ตั๋วแลกของที่ระลึก (เจ้าหน้าที่สไลด์)
 * หน้านี้ดึงข้อมูลใหม่เสมอและรีเฟรชอัตโนมัติ สถานะจึงเปลี่ยนทันทีเมื่อเจ้าหน้าที่สแกนเช็คอิน
 */
export default function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const ready = rewardEligible(survey, checkedIn, p.surveyDone);

  return (
    <ParticipantPage email={email} p={p}>
      <div className="space-y-4">
        <MissionStepper checkedIn={checkedIn} surveyEnabled={survey.enabled} surveyDone={p.surveyDone} rewardReady={!!p.rewardClaimedAt} />
        {!checkedIn ? (
          <TicketCard code={p.code} name={p.name} school={p.school} slot={p.slot} />
        ) : !ready ? (
          <WelcomeCard name={p.name} school={p.school} checkedInAt={p.checkedInAt!} code={p.code} />
        ) : (
          <RewardTicket name={p.name} school={p.school} claimedAt={p.rewardClaimedAt} />
        )}
      </div>
    </ParticipantPage>
  );
}
