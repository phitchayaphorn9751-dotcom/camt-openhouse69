import QRCode from "qrcode";
import ParticipantPage from "@/components/ParticipantPage";
import PassAccordion from "@/components/PassAccordion";
import { qrPayload } from "@/lib/code";
import { getMyQueue } from "@/lib/queue";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * แท็บ "บัตรผ่าน": 3 ขั้น (เช็คอิน → ประเมิน → รับรางวัล) เรียงเป็น Accordion
 * หน้านี้ดึงข้อมูลใหม่เสมอและรีเฟรชอัตโนมัติ สถานะจึงเปลี่ยนทันทีเมื่อเจ้าหน้าที่สแกนเช็คอิน
 */
export default async function HomeView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  // QR แสดงเสมอ (เปิดแถวเช็คอินแล้วเห็น QR เดิม พร้อมป้ายบอกว่าเช็คอินแล้ว)
  const [qr, queue] = await Promise.all([
    QRCode.toDataURL(qrPayload(p.code), { margin: 1, width: 720, errorCorrectionLevel: "M" }),
    checkedIn ? getMyQueue(p.id) : Promise.resolve({ enabled: true, ticket: null, waiting: {} }),
  ]);

  return (
    <ParticipantPage email={email} p={p}>
      <PassAccordion
        flow={{ checkedIn, surveyEnabled: survey.enabled, surveyDone: p.surveyDone, claimed: !!p.rewardClaimedAt }}
        name={p.name} school={p.school} slot={p.slot} code={p.code} qr={qr} claimedAt={p.rewardClaimedAt}
        queue={queue} interests={p.interests}
      />
    </ParticipantPage>
  );
}
