import LockedCard from "@/components/LockedCard";
import ParticipantPage from "@/components/ParticipantPage";
import SurveyForm from "@/components/SurveyForm";
import { getT } from "@/lib/i18n-server";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

export default async function SurveyView({ email, p, survey }: { email: string; p: P; survey: Survey }) {
  const checkedIn = !!p.checkedInAt;
  const t = await getT();

  let body: React.ReactNode;
  if (!survey.enabled) {
    body = <LockedCard icon="🎁" title={t("ไม่มีแบบประเมินในตอนนี้")} text={t("ไม่ต้องทำแบบประเมิน เมื่อเช็คอินแล้วรับตั๋วรางวัลได้เลย")} href="/my" cta={t("กลับไปที่ตั๋วของฉัน")} />;
  } else if (!checkedIn) {
    body = <LockedCard title={t("เช็คอินก่อนจึงทำแบบประเมินได้")} text={t("ให้เจ้าหน้าที่สแกน QR ตั๋วเข้างานของคุณที่จุดลงทะเบียน แล้วกลับมาที่หน้านี้")} href="/my" cta={t("ไปที่ตั๋วของฉัน")} />;
  } else if (p.surveyDone) {
    body = <LockedCard icon="✓" title={t("ทำแบบประเมินแล้ว")} text={t("ขอบคุณที่ร่วมตอบแบบประเมิน ตั๋วแลกของรางวัลของคุณพร้อมแล้ว")} href="/my" cta={t("ดูตั๋วรางวัล")} />;
  } else {
    body = <SurveyForm survey={survey} />;
  }

  const showForm = survey.enabled && checkedIn && !p.surveyDone;
  return (
    <ParticipantPage email={email} p={p} back title={showForm ? survey.title : t("แบบประเมิน")} subtitle={showForm ? survey.description || undefined : undefined}>
      {body}
    </ParticipantPage>
  );
}
