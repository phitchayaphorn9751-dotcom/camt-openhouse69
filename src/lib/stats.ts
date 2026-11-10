import { db } from "@/lib/db";
import { getSurvey } from "@/lib/survey-server";
import { groupStats, groupedPeople, type GroupStat } from "@/lib/groups";

export type DashboardStats = {
  registered: number; walkin: number; checkedIn: number; surveyDone: number; rewardClaimed: number;
  surveyEnabled: boolean; at: string;
  groups: GroupStat[]; // ว่าง = ยังไม่มีกลุ่ม
  general: { members: number; checkedIn: number }; // ผู้เข้าร่วมทั่วไป = ไม่อยู่กลุ่มใดเลย (เช่น ลงทะเบียนผ่านเว็บ)
};

const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

/** ตัวเลขสรุปบน Dashboard (ลงทะเบียน / เข้างาน / ตอบแบบประเมิน / รับรางวัล) ดึงพร้อมกันในรอบเดียว */
export async function getDashboardStats(): Promise<DashboardStats> {
  const sb = db();
  const head = { count: "exact" as const, head: true };
  const [registered, walkin, checkedIn, surveyDone, rewardClaimed, survey, groups, grouped] = await Promise.all([
    count(sb.from("participants").select("id", head)),
    count(sb.from("participants").select("id", head).eq("source", "walkin")),
    count(sb.from("checkins").select("id", head)),
    count(sb.from("participants").select("id", head).not("extra->survey", "is", null)),
    count(sb.from("participants").select("id", head).not("extra->reward", "is", null)),
    getSurvey(),
    groupStats().catch(() => [] as GroupStat[]),
    groupedPeople().catch(() => ({ people: 0, checked: 0 })),
  ]);
  return {
    registered, walkin, checkedIn, surveyDone, rewardClaimed,
    surveyEnabled: survey.enabled, at: new Date().toISOString(), groups,
    general: { members: Math.max(registered - grouped.people, 0), checkedIn: Math.max(checkedIn - grouped.checked, 0) },
  };
}
