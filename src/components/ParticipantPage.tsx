import AppHeader from "@/components/AppHeader";
import LiveRefresh from "@/components/LiveRefresh";
import ParticipantNav from "@/components/ParticipantNav";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * โครงหน้าของผู้เข้าร่วมภายในแอป: หัวส้ม → (แบนเนอร์เต็มความกว้าง) → เนื้อหาพื้นสว่าง → แถบเมนูล่างแบบแคปซูลลอย
 */
export default function ParticipantPage({
  email, p, survey, title, subtitle, hero, compact, children,
}: { email: string; p: P; survey: Survey; title?: string; subtitle?: string; hero?: React.ReactNode; compact?: boolean; children: React.ReactNode }) {
  const checkedIn = !!p.checkedInAt;
  const eligible = rewardEligible(survey, checkedIn, p.surveyDone);
  return (
    <div className="pp relative min-h-dvh" style={{ overflow: "clip" }}>
      <div aria-hidden className="pp-glow" />
      <AppHeader email={email} />
      {hero}
      <main className={`relative mx-auto w-full max-w-md px-4 ${compact ? "pb-32 pt-3" : "pb-36 pt-5"}`}>
        {(title || subtitle) && (
          <div className="mb-4">
            {title && <h1 className="text-2xl font-extrabold leading-tight">{title}</h1>}
            {subtitle && <p className="pp-muted mt-1 text-[14px]">{subtitle}</p>}
          </div>
        )}
        <LiveRefresh active={!checkedIn} />
        {children}
      </main>
      <ParticipantNav surveyEnabled={survey.enabled} surveyLocked={!checkedIn} rewardLocked={!eligible} />
    </div>
  );
}
