import ParticipantPage from "@/components/ParticipantPage";
import EventImage from "@/components/EventImage";
import EventBadge from "@/components/EventBadge";
import MissionStepper from "@/components/MissionStepper";
import RewardTicket from "@/components/RewardTicket";
import TicketCard from "@/components/TicketCard";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * หน้าแรกของผู้เข้าร่วม: การ์ดเปลี่ยนร่างตามขั้นตอน
 * 1) ยังไม่เช็คอิน = ตั๋ว + QR  2) เช็คอินแล้ว = ป้ายสำเร็จ + ปุ่มทำแบบประเมิน  3) พร้อมรับรางวัล = ตั๋วรางวัลโทนม่วง-ทอง
 */
export default function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const ready = rewardEligible(survey, checkedIn, p.surveyDone);

  return (
    <ParticipantPage email={email} p={p} survey={survey} hero={<EventImage name="banner" bleed />}>
      <div className="space-y-4">
        <EventBadge />
        {ready ? (
          <RewardTicket code={p.code} name={p.name} school={p.school} />
        ) : (
          <TicketCard
            code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt}
            cta={checkedIn && survey.enabled && !p.surveyDone ? { href: "/survey", text: "กดเพื่อทำแบบประเมินรับของรางวัล" } : undefined}
          />
        )}
        <MissionStepper checkedIn={checkedIn} surveyEnabled={survey.enabled} surveyDone={p.surveyDone} rewardReady={ready} />
      </div>
    </ParticipantPage>
  );
}
