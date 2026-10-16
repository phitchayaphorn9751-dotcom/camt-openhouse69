import CenterShell from "@/components/CenterShell";
import LiveRefresh from "@/components/LiveRefresh";
import ParticipantNav from "@/components/ParticipantNav";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** โครงหน้าของผู้เข้าร่วมทุกหน้า: พื้นส้ม + แถบบน (บัญชี) + แถบเมนูล่าง */
export default function ParticipantPage({
  email, p, survey, title, subtitle, children,
}: { email: string; p: P; survey: Survey; title?: string; subtitle?: string; children: React.ReactNode }) {
  const checkedIn = !!p.checkedInAt;
  const eligible = rewardEligible(survey, checkedIn, p.surveyDone);
  return (
    <CenterShell
      title={title} subtitle={subtitle} account={{ email }} showLogo={false}
      nav={<ParticipantNav surveyEnabled={survey.enabled} surveyLocked={!checkedIn} rewardLocked={!eligible} />}
    >
      <LiveRefresh active={!checkedIn} />
      {children}
    </CenterShell>
  );
}
