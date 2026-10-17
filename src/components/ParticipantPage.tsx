import Link from "next/link";
import AppHeader from "@/components/AppHeader";
import LiveRefresh from "@/components/LiveRefresh";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * โครงหน้าของผู้เข้าร่วมภายในแอป: พื้นส้มไล่สี → หัวแอป → (แบนเนอร์เต็มความกว้าง) → การ์ดเรียงต่อกัน (ไม่มีแถบเมนูล่าง)
 */
export default function ParticipantPage({
  email, p, title, subtitle, hero, back, children,
}: { email: string; p: P; survey?: Survey; title?: string; subtitle?: string; hero?: React.ReactNode; back?: boolean; children: React.ReactNode }) {
  const checkedIn = !!p.checkedInAt;
  return (
    <div className="pp relative min-h-dvh" style={{ overflow: "clip" }}>
      <div aria-hidden className="pp-texture" />
      <div aria-hidden className="pp-decor" />
      <AppHeader email={email} />
      {hero}
      <main className="relative mx-auto w-full max-w-md px-4 pb-10 pt-3">
        {back && <Link href="/my" className="mb-3 inline-flex items-center gap-1 text-[0.875rem] font-semibold text-white/90">← ตั๋วของฉัน</Link>}
        {(title || subtitle) && (
          <div className="mb-4 text-center">
            {title && <h1 className="text-[1.75rem] font-extrabold leading-tight">{title}</h1>}
            {subtitle && <p className="mt-1.5 text-[0.875rem] leading-snug text-white/90">{subtitle}</p>}
          </div>
        )}
        <LiveRefresh active={!checkedIn} />
        {children}
      </main>
    </div>
  );
}
