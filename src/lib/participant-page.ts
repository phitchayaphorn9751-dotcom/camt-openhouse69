import { redirect } from "next/navigation";
import { getMe } from "@/lib/me";
import { rewardEligible } from "@/lib/survey";
import { getSurvey } from "@/lib/survey-server";

/** โหลดข้อมูลผู้เข้าร่วมที่ล็อกอินอยู่สำหรับหน้าของผู้ใช้ (ยังไม่ล็อกอิน/ยังไม่ลงทะเบียนจะพาไปหน้าที่ถูกต้อง) */
export async function loadParticipant() {
  const [me, survey] = await Promise.all([getMe(), getSurvey()]);
  if (!me) redirect("/");
  if (!me.participant) redirect("/register");
  const p = me.participant;
  const checkedIn = !!p.checkedInAt;
  return { email: me.email, p, survey, checkedIn, eligible: rewardEligible(survey, checkedIn, p.surveyDone) };
}
