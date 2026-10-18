import { db } from "@/lib/db";

export type HistoryRow = { checked_in_at: string; method: string; station: string | null; participants: { name: string; school: string | null; source: string } | { name: string; school: string | null; source: string }[] | null };
export type History = { rows: HistoryRow[]; total: number; morning: number; afternoon: number };

/** ประวัติการเช็คอินของวันนี้ (เวลาไทย) เรียงล่าสุดก่อน พร้อมจำนวนช่วงเช้า/บ่าย */
export async function todayHistory(limitIn = 20): Promise<History> {
  const limit = Math.min(limitIn, 100);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date()); // YYYY-MM-DD
  const since = new Date(`${day}T00:00:00+07:00`).toISOString();
  const noon = new Date(`${day}T12:00:00+07:00`).toISOString();
  const sb = db();
  const [{ data, count, error }, { count: morning }] = await Promise.all([
    sb.from("checkins")
      .select("checked_in_at, method, station, participants(name, school, source)", { count: "exact" })
      .gte("checked_in_at", since)
      .order("checked_in_at", { ascending: false })
      .limit(limit),
    sb.from("checkins").select("id", { count: "exact", head: true }).gte("checked_in_at", since).lt("checked_in_at", noon),
  ]);
  if (error) throw new Error("query failed");
  const total = count ?? 0;
  return { rows: (data ?? []) as unknown as HistoryRow[], total, morning: morning ?? 0, afternoon: Math.max(total - (morning ?? 0), 0) };
}
