import Link from "next/link";
import CenterShell from "@/components/CenterShell";
import LiveRefresh from "@/components/LiveRefresh";
import RewardTicket from "@/components/RewardTicket";
import TicketCard from "@/components/TicketCard";
import type { Me } from "@/lib/me";
import { rewardEligible, type Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** หน้าหลักของผู้เข้าร่วม: ตั๋วเข้างาน → แบบประเมิน (ทำได้หลังเช็คอิน) → ตั๋วแลกของรางวัล (ได้หลังประเมิน) */
export default function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const eligible = rewardEligible(survey, checkedIn, p.surveyDone);

  return (
    <CenterShell title="หน้าหลัก" subtitle="ตั๋วเข้างานและแบบประเมินของคุณ" account={{ email }} showLogo={false}>
      <LiveRefresh active={!checkedIn || (eligible && !p.rewardAt)} />
      <div className="space-y-4">
        <TicketCard code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt} />

        {survey.enabled && (
          <section className="card p-5">
            <div className="flex items-start gap-3">
              <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl ${p.surveyDone ? "bg-emerald-100" : checkedIn ? "bg-orange-100" : "bg-page"}`}>
                {p.surveyDone ? "✓" : checkedIn ? "📝" : "🔒"}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{survey.title}</h2>
                {p.surveyDone ? (
                  <p className="mt-1 text-[14px] text-muted">ขอบคุณที่ทำแบบประเมิน คุณได้รับตั๋วแลกของรางวัลแล้ว</p>
                ) : checkedIn ? (
                  <>
                    <p className="mt-1 text-[14px] text-muted">{survey.description || "ทำแบบประเมินเพื่อรับตั๋วแลกของรางวัล"}</p>
                    <Link href="/survey" className="btn mt-4 w-full">ทำแบบประเมิน</Link>
                  </>
                ) : (
                  <p className="mt-1 text-[14px] text-muted">
                    เช็คอินที่งานก่อน (ให้เจ้าหน้าที่สแกน QR ด้านบน) แล้วจึงทำแบบประเมินได้ ตั๋วแลกของรางวัลจะแสดงที่นี่หลังทำแบบประเมินเสร็จ
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {eligible && <RewardTicket code={p.code} name={p.name} redeemedAt={p.rewardAt} />}
      </div>
    </CenterShell>
  );
}
