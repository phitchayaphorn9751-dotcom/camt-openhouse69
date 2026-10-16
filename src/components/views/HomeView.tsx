import Link from "next/link";
import EventImage from "@/components/EventImage";
import ParticipantPage from "@/components/ParticipantPage";
import TicketCard from "@/components/TicketCard";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/** หน้าแรกของผู้เข้าร่วม: แบนเนอร์งาน + ตั๋วเข้างาน + ขั้นตอนถัดไป */
export default function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;

  let next: { text: string; href?: string; cta?: string };
  if (!checkedIn) {
    next = { text: survey.enabled ? "แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน แล้วจึงทำแบบประเมินเพื่อรับตั๋วรางวัลได้" : "แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน แล้วจะได้รับตั๋วรางวัล" };
  } else if (survey.enabled && !p.surveyDone) {
    next = { text: "เช็คอินแล้ว ทำแบบประเมินเพื่อรับตั๋วแลกของรางวัล", href: "/survey", cta: "ทำแบบประเมิน" };
  } else {
    next = { text: "คุณได้รับตั๋วแลกของรางวัลแล้ว", href: "/reward", cta: "ดูตั๋วรางวัล" };
  }

  return (
    <ParticipantPage email={email} p={p} survey={survey} hero={<EventImage name="banner" bleed />}>
      <div className="space-y-4">
        <TicketCard code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt} />
        <section className="card p-5 text-center">
          <p className="text-[14px] text-muted">{next.text}</p>
          {next.href && next.cta && <Link href={next.href} className="btn mt-3 w-full">{next.cta}</Link>}
        </section>
      </div>
    </ParticipantPage>
  );
}
