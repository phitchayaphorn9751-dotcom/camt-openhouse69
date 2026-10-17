import EventImage from "@/components/EventImage";
import ParticipantPage from "@/components/ParticipantPage";
import TicketCard from "@/components/TicketCard";
import type { Me } from "@/lib/me";
import MissionStepper from "@/components/MissionStepper";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** หน้าแรกของผู้เข้าร่วม: แบนเนอร์งาน + ตั๋วเข้างาน + ขั้นตอนถัดไป */
export default function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;

  return (
    <ParticipantPage email={email} p={p} survey={survey} hero={<EventImage name="banner" bleed />}>
      <div className="space-y-4">
        <TicketCard code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt} />
        <MissionStepper checkedIn={checkedIn} surveyEnabled={survey.enabled} surveyDone={p.surveyDone} rewardReady={rewardEligible(survey, checkedIn, p.surveyDone)} />
      </div>
    </ParticipantPage>
  );
}
