import { db } from "@/lib/db";
import { getSurvey } from "@/lib/survey-server";

export type RecentCheckin = {
  checked_in_at: string; method: string; station: string | null;
  participants: { name: string; school: string | null; source: string } | { name: string; school: string | null; source: string }[] | null;
};
export type DashboardStats = {
  registered: number; walkin: number; checkedIn: number; surveyDone: number; rewardClaimed: number;
  surveyEnabled: boolean; recent: RecentCheckin[]; at: string;
};

const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

/** ตัวเลขสรุปบน Dashboard (ลงทะเบียน / เข้างาน / ตอบแบบประเมิน / รับรางวัล) ดึงพร้อมกันในรอบเดียว */
export async function getDashboardStats(): Promise<DashboardStats> {
  const sb = db();
  const head = { count: "exact" as const, head: true };
  const [registered, walkin, checkedIn, surveyDone, rewardClaimed, recent, survey] = await Promise.all([
    count(sb.from("participants").select("id", head)),
    count(sb.from("participants").select("id", head).eq("source", "walkin")),
    count(sb.from("checkins").select("id", head)),
    count(sb.from("participants").select("id", head).not("extra->survey", "is", null)),
    count(sb.from("participants").select("id", head).not("extra->reward", "is", null)),
    sb.from("checkins").select("checked_in_at, method, station, participants(name, school, source)").order("checked_in_at", { ascending: false }).limit(8),
    getSurvey(),
  ]);
  return {
    registered, walkin, checkedIn, surveyDone, rewardClaimed,
    surveyEnabled: survey.enabled, recent: (recent.data ?? []) as unknown as RecentCheckin[], at: new Date().toISOString(),
  };
}
