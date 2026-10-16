import LockedCard from "@/components/LockedCard";
import ParticipantPage from "@/components/ParticipantPage";
import RewardTicket from "@/components/RewardTicket";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";
import { rewardEligible } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** ตั๋วแลกของรางวัล: ได้หลังเช็คอิน และทำแบบประเมินแล้ว (หรือไม่ได้เปิดแบบประเมิน) */
export default function RewardView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const eligible = rewardEligible(survey, !!p.checkedInAt, p.surveyDone);

  let body: React.ReactNode;
  if (eligible) {
    body = <RewardTicket code={p.code} name={p.name} school={p.school} />;
  } else if (!checkedIn) {
    body = <LockedCard title="ยังไม่ได้เช็คอิน" text="ให้เจ้าหน้าที่สแกน QR ตั๋วเข้างานของคุณก่อน จึงจะได้รับตั๋วแลกของรางวัล" href="/my" cta="ไปที่ตั๋วของฉัน" />;
  } else {
    body = <LockedCard icon="📝" title="ทำแบบประเมินก่อน" text={survey.description || "ทำแบบประเมินให้เสร็จเพื่อรับตั๋วแลกของรางวัล"} href="/survey" cta="ทำแบบประเมิน" />;
  }

  return (
    <ParticipantPage email={email} p={p} survey={survey} title="ตั๋วรางวัล">
      {body}
    </ParticipantPage>
  );
}
