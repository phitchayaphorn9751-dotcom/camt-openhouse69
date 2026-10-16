import LockedCard from "@/components/LockedCard";
import ParticipantPage from "@/components/ParticipantPage";
import SurveyForm from "@/components/SurveyForm";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

export default function SurveyView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;

  let body: React.ReactNode;
  if (!survey.enabled) {
    body = <LockedCard icon="🎁" title="ไม่มีแบบประเมินในตอนนี้" text="ไม่ต้องทำแบบประเมิน เมื่อเช็คอินแล้วรับตั๋วรางวัลได้เลย" href="/reward" cta="ไปที่ตั๋วรางวัล" />;
  } else if (!checkedIn) {
    body = <LockedCard title="เช็คอินก่อนจึงทำแบบประเมินได้" text="ให้เจ้าหน้าที่สแกน QR ตั๋วเข้างานของคุณที่จุดลงทะเบียน แล้วกลับมาที่หน้านี้" href="/my" cta="ไปที่ตั๋วของฉัน" />;
  } else if (p.surveyDone) {
    body = <LockedCard icon="✓" title="ทำแบบประเมินแล้ว" text="ขอบคุณที่ร่วมตอบแบบประเมิน ตั๋วแลกของรางวัลของคุณพร้อมแล้ว" href="/reward" cta="ดูตั๋วรางวัล" />;
  } else {
    body = <SurveyForm survey={survey} />;
  }

  const showForm = survey.enabled && checkedIn && !p.surveyDone;
  return (
    <ParticipantPage email={email} p={p} survey={survey} title={showForm ? survey.title : "แบบประเมิน"} subtitle={showForm ? survey.description || undefined : undefined}>
      {body}
    </ParticipantPage>
  );
}
