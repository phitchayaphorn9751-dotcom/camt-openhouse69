import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import type { History, HistoryRow } from "@/lib/checkin-history";

/** เช็คอินแยกต่อกลุ่ม (ตาราง group_checkins · ดู 0009_group_checkins.sql) แยกจากเช็คอินงาน Open House ในตาราง checkins */
type PgErr = { code?: string; message?: string } | null;
export const tableMissing = (e: PgErr) => !!e && (e.code === "42P01" || e.code === "PGRST205" || /group_checkins/.test(e.message ?? "") && /does not exist|schema cache|not find/i.test(e.message ?? ""));

export async function insertGroupCheckin(pid: string, gid: string, station: string | null, staff: string, method: "qr" | "manual"): Promise<{ status: "ok" | "duplicate"; at: string } | { status: "missing" } | { status: "error" }> {
  const sb = db();
  const { data, error } = await sb.from("group_checkins").insert({ participant_id: pid, group_id: gid, station, staff, method }).select("checked_in_at").single();
  if (!error) return { status: "ok", at: data.checked_in_at as string };
  if (tableMissing(error)) return { status: "missing" };
  if (error.code === "23505") {
    const { data: prev } = await sb.from("group_checkins").select("checked_in_at").eq("participant_id", pid).eq("group_id", gid).single();
    return { status: "duplicate", at: (prev?.checked_in_at as string) ?? "" };
  }
  return { status: "error" };
}

/** ประวัติเช็คอินวันนี้ (เวลาไทย) ของกลุ่มหนึ่ง เรียงล่าสุดก่อน พร้อมจำนวนเช้า/บ่าย — ตารางยังไม่พร้อม = ว่าง */
export async function groupHistory(gid: string, limitIn = 20): Promise<History> {
  const limit = Math.min(limitIn, 100);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  const since = new Date(`${day}T00:00:00+07:00`).toISOString();
  const noon = new Date(`${day}T12:00:00+07:00`).toISOString();
  const sb = db();
  const [{ data, count, error }, { count: morning }] = await Promise.all([
    sb.from("group_checkins").select("checked_in_at, method, station, participants(name, school, source)", { count: "exact" }).eq("group_id", gid).gte("checked_in_at", since).order("checked_in_at", { ascending: false }).limit(limit),
    sb.from("group_checkins").select("id", { count: "exact", head: true }).eq("group_id", gid).gte("checked_in_at", since).lt("checked_in_at", noon),
  ]);
  if (error) {
    if (tableMissing(error)) return { rows: [], total: 0, morning: 0, afternoon: 0 };
    throw new Error("query failed");
  }
  const total = count ?? 0;
  return { rows: (data ?? []) as unknown as HistoryRow[], total, morning: morning ?? 0, afternoon: Math.max(total - (morning ?? 0), 0) };
}

/** สถานะเช็คอินของกลุ่มสำหรับรายชื่อ id ที่ค้นหา: { id: เวลาเช็คอิน } */
export async function groupCheckedMap(gid: string, ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const { data, error } = await db().from("group_checkins").select("participant_id, checked_in_at").eq("group_id", gid).in("participant_id", ids.slice(0, 100));
  if (error) return {};
  return Object.fromEntries((data ?? []).map((r) => [r.participant_id as string, r.checked_in_at as string]));
}

/** เช็คอินแยกกลุ่มทั้งหมด ไว้ทำสถิติ: [{ group_id, participant_id, checked_in_at }] — ตารางยังไม่พร้อม = ว่าง */
export async function allGroupCheckins(): Promise<{ group_id: string; participant_id: string; checked_in_at: string }[]> {
  const { data, error } = await fetchAll(() => db().from("group_checkins").select("group_id, participant_id, checked_in_at").order("id"));
  return error ? [] : (data as { group_id: string; participant_id: string; checked_in_at: string }[]);
}
