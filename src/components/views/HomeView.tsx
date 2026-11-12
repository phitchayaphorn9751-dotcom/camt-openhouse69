import QRCode from "qrcode";
import DigitalId from "@/components/DigitalId";
import ProfileHeader from "@/components/ProfileHeader";
import ParticipantPage from "@/components/ParticipantPage";
import PersonSwitch from "@/components/PersonSwitch";
import PassAccordion from "@/components/PassAccordion";
import { qrPayload } from "@/lib/code";
import type { Me } from "@/lib/me";
import { getMyQueue } from "@/lib/queue";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * หน้า "ตั๋วของฉัน": ทักทาย → ขั้นตอน (เช็คอิน → คิว → ประเมิน → รางวัล) เรียงเป็น Accordion
 * เดสก์ท็อปมีบัตรประจำตัว QR ค้างอยู่คอลัมน์ขวา · หน้านี้รีเฟรชอัตโนมัติเมื่อสถานะเปลี่ยน
 */
export default async function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const [qr, queue] = await Promise.all([
    QRCode.toDataURL(qrPayload(p.code), { margin: 1, width: 720, errorCorrectionLevel: "M" }),
    checkedIn ? getMyQueue(p.id) : Promise.resolve({ enabled: true, ticket: null, waiting: {}, closed: [] }),
  ]);

  return (
    <ParticipantPage
      email={email} p={p}
      profile={<>{p.people.length > 1 && <div className="mb-3"><PersonSwitch people={p.people} currentId={p.id} /></div>}<ProfileHeader code={p.code} name={p.name} school={p.school} level={p.level} grade={p.grade} slot={p.slot} branch={p.interests[0]} /></>}
      aside={<DigitalId code={p.code} qr={qr} checkedIn={checkedIn} />}
    >
      <PassAccordion
        flow={{ checkedIn, surveyEnabled: survey.enabled, surveyDone: p.surveyDone, claimed: !!p.rewardClaimedAt, prize: p.prize, prizesOn: p.prizesOn, soldOut: !!p.prizeSoldOut }}
        code={p.code} qr={qr} claimedAt={p.rewardClaimedAt} prize={p.prize} prizesOn={p.prizesOn} soldOut={p.prizeSoldOut}
        queue={queue}
      />
    </ParticipantPage>
  );
}
