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
  email, p, survey, title, subtitle, hero, children,
}: { email: string; p: P; survey: Survey; title?: string; subtitle?: string; hero?: React.ReactNode; children: React.ReactNode }) {
  const checkedIn = !!p.checkedInAt;
  const eligible = rewardEligible(survey, checkedIn, p.surveyDone);
  return (
    <div className="relative min-h-dvh bg-[#070B19] text-white" style={{ overflow: "clip" }}>
      <div
        aria-hidden className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "linear-gradient(rgba(148,163,184,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.05) 1px, transparent 1px)", backgroundSize: "40px 40px" }}
      />
      <div aria-hidden className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-28 top-[22rem] h-72 w-72 rounded-full bg-purple-600/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-28 top-[46rem] h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
      <AppHeader email={email} />
      {hero}
      <main className="relative mx-auto w-full max-w-md px-4 pb-36 pt-5">
        {(title || subtitle) && (
          <div className="mb-4">
            {title && <h1 className="text-2xl font-extrabold leading-tight">{title}</h1>}
            {subtitle && <p className="mt-1 text-[14px] text-slate-400">{subtitle}</p>}
          </div>
        )}
        <LiveRefresh active={!checkedIn} />
        {children}
      </main>
      <ParticipantNav surveyEnabled={survey.enabled} surveyLocked={!checkedIn} rewardLocked={!eligible} />
    </div>
  );
}
