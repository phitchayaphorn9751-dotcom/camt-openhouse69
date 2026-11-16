import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { allGroupCheckins } from "@/lib/group-checkin";
import { slotBucket } from "@/lib/slot";

export type Group = { id: string; label: string; color: string; sort: number };
export type GroupStat = Group & { members: number; checkedIn: number };

export const GROUP_COLORS = ["#ff7a00", "#00b8cc", "#7c5cff", "#16a34a", "#e11d48", "#eab308", "#2563eb", "#db2777"];

/** รายการกลุ่ม (เรียงตามลำดับ) — ถ้ายังไม่ได้รัน SQL ตารางกลุ่ม จะคืนรายการว่างแทนที่จะพัง */
export async function listGroups(): Promise<Group[]> {
  const { data, error } = await db().from("user_groups").select("id, label, color, sort").order("sort").order("created_at");
  if (error) return [];
  return (data ?? []) as Group[];
}

/** กลุ่มพร้อมจำนวนสมาชิกและจำนวนที่เช็คอินแล้ว */
export async function groupStats(): Promise<GroupStat[]> {
  const sb = db();
  const groups = await listGroups();
  if (!groups.length) return [];
  const { data } = await fetchAll(() => sb.from("participant_groups").select("group_id, participants!inner(checkins(id))").order("group_id").order("participant_id"));
  const m = new Map<string, { members: number; checkedIn: number }>();
  for (const g of groups) m.set(g.id, { members: 0, checkedIn: 0 });
  for (const row of (data ?? []) as unknown as { group_id: string; participants: { checkins: unknown } | { checkins: unknown }[] }[]) {
    const p = Array.isArray(row.participants) ? row.participants[0] : row.participants;
    const c = m.get(row.group_id);
    if (!c) continue;
    c.members++;
    const ck = p?.checkins;
    if (Array.isArray(ck) ? ck.length > 0 : !!ck) c.checkedIn++;
  }
  return groups.map((g) => ({ ...g, ...(m.get(g.id) as { members: number; checkedIn: number }) }));
}

/** หาหรือสร้างกลุ่มจากชื่อ (ใช้ตอนนำเข้าที่ระบุชื่อกลุ่มในไฟล์) */
export async function ensureGroup(label: string): Promise<Group | null> {
  const name = label.trim().slice(0, 60);
  if (!name) return null;
  const sb = db();
  const { data: hit } = await sb.from("user_groups").select("id, label, color, sort").ilike("label", name.replace(/[%_]/g, "\\$&")).limit(1).maybeSingle();
  if (hit) return hit as Group;
  const { count } = await sb.from("user_groups").select("id", { count: "exact", head: true });
  const n = count ?? 0;
  const { data, error } = await sb.from("user_groups").insert({ label: name, color: GROUP_COLORS[n % GROUP_COLORS.length], sort: n }).select("id, label, color, sort").single();
  if (!error) return data as Group;
  // ชนกับคำขอที่สร้างพร้อมกัน → อ่านซ้ำ
  const { data: again } = await sb.from("user_groups").select("id, label, color, sort").ilike("label", name.replace(/[%_]/g, "\\$&")).limit(1).maybeSingle();
  return (again as Group) ?? null;
}

/** กลุ่มของผู้เข้าร่วมแต่ละคน (id → กลุ่ม[]) ใช้แสดงป้ายกลุ่ม/ส่งออก — ตารางกลุ่มไม่พร้อม = คืนว่าง */
export async function groupsByParticipant(ids: string[]): Promise<Map<string, Group[]>> {
  const out = new Map<string, Group[]>();
  if (!ids.length) return out;
  const groups = await listGroups();
  if (!groups.length) return out;
  const byId = new Map(groups.map((g) => [g.id, g]));
  const { data } = await db().from("participant_groups").select("participant_id, group_id").in("participant_id", ids.slice(0, 1000));
  for (const r of data ?? []) {
    const g = byId.get(r.group_id as string);
    if (!g) continue;
    const a = out.get(r.participant_id as string) ?? [];
    a.push(g);
    out.set(r.participant_id as string, a);
  }
  for (const a of out.values()) a.sort((x, y) => x.sort - y.sort);
  return out;
}

/** ผู้เข้าร่วมคนนี้อยู่ในกลุ่มนี้หรือไม่ */
export async function isInGroup(participantId: string, groupId: string): Promise<boolean> {
  const { count } = await db().from("participant_groups").select("participant_id", { count: "exact", head: true }).eq("participant_id", participantId).eq("group_id", groupId);
  return (count ?? 0) > 0;
}

/** จำนวนคน (ไม่ซ้ำ) ที่อยู่ในกลุ่มอย่างน้อย 1 กลุ่ม และในนั้นเช็คอินแล้วกี่คน — ใช้หาจำนวน "ผู้เข้าร่วมทั่วไป" */
export async function groupedPeople(): Promise<{ people: number; checked: number }> {
  const { data, error } = await fetchAll(() => db().from("participant_groups").select("participant_id, participants!inner(checkins(id))").order("participant_id").order("group_id"));
  if (error) return { people: 0, checked: 0 };
  const seen = new Map<string, boolean>();
  for (const row of (data ?? []) as unknown as { participant_id: string; participants: { checkins: unknown } | { checkins: unknown }[] }[]) {
    const p = Array.isArray(row.participants) ? row.participants[0] : row.participants;
    const ck = p?.checkins;
    seen.set(row.participant_id, Array.isArray(ck) ? ck.length > 0 : !!ck);
  }
  return { people: seen.size, checked: [...seen.values()].filter(Boolean).length };
}

export type DayCount = { checkedIn: number; registered: number };
export type RegBasis = "form" | "checkin" | "group" | "assumed";
/** กลุ่มที่มีงานเฉพาะวันเดียว: จับจากชื่อกลุ่ม (Roblox แข่งวันที่ 13 พ.ย. เท่านั้น) */
const GROUP_EVENT_DAY: { match: RegExp; day: string }[] = [{ match: /roblox/i, day: "2026-11-13" }];
const LAST_EVENT_DAY = "2026-11-13";
/**
 * จำนวนต่อกลุ่มแยกวัน: เช็คอิน = นับจากวันที่เช็คอินจริง (เวลาไทย) · ลงทะเบียน = วันที่ระบุตอนลงทะเบียน (ถ้ามี) ที่ไม่มีวัน = unknown
 * คีย์กลุ่ม "none" = ผู้เข้าร่วมทั่วไป (ไม่อยู่กลุ่มใด)
 */
export async function groupDays(): Promise<{ days: string[]; groups: Record<string, { byDay: Record<string, DayCount>; unknown: number }>; groupCk: Record<string, Record<string, number>>; totalByDay: Record<string, number>; regByDay: Record<string, number>; regBasis: Record<string, Record<RegBasis, number>>; regUnknown: number; shownTotal: Record<string, number>; regDayOf: Record<string, string | null> }> {
  const sb = db();
  const labels = await listGroups();
  const [pg, ck, ps, gck] = await Promise.all([
    fetchAll(() => sb.from("participant_groups").select("participant_id, group_id").order("participant_id").order("group_id")),
    fetchAll(() => sb.from("checkins").select("participant_id, checked_in_at").order("checked_in_at", { ascending: true }).order("id")),
    fetchAll(() => sb.from("participants").select("id, extra").order("id")),
    allGroupCheckins(),
  ]);
  const bkk = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(iso));
  const gOf = new Map<string, string[]>();
  for (const r of (pg.data ?? []) as { participant_id: string; group_id: string }[]) (gOf.get(r.participant_id) ?? gOf.set(r.participant_id, []).get(r.participant_id)!).push(r.group_id);
  const inDay = new Map<string, string>();
  for (const r of (ck.data ?? []) as { participant_id: string; checked_in_at: string }[]) if (!inDay.has(r.participant_id)) inDay.set(r.participant_id, bkk(r.checked_in_at));
  const out: Record<string, { byDay: Record<string, DayCount>; unknown: number }> = {};
  const daySet = new Set<string>(["2026-11-12", "2026-11-13"]);
  const regByDay: Record<string, number> = {};
  const regBasis: Record<string, Record<RegBasis, number>> = {};
  let regUnknown = 0;
  const regDayOf: Record<string, string | null> = {};
  const eventDay = new Map<string, string>(); // group id -> วันที่จัดงานของกลุ่ม
  for (const gr of labels) { const m = GROUP_EVENT_DAY.find((x) => x.match.test(gr.label)); if (m) eventDay.set(gr.id, m.day); }
  const todayBkk = bkk(new Date().toISOString());
  const cell = (gid: string, d: string) => ((out[gid] ??= { byDay: {}, unknown: 0 }).byDay[d] ??= { checkedIn: 0, registered: 0 });
  for (const p of (ps.data ?? []) as { id: string; extra: { slot?: string; slotKey?: string } | null }[]) {
    const gids = gOf.get(p.id) ?? ["none"];
    const b = slotBucket(p.extra?.slot, p.extra?.slotKey);
    const ciDay = inDay.get(p.id) ?? null;
    // วันที่ลงทะเบียน: ที่ระบุในข้อมูล > วันงานของกลุ่ม (เช่น Roblox = 13) > วันที่เช็คอินจริง > คาดว่าเป็นวันถัดไป (ยังไม่ถึงวันสุดท้ายและยังไม่เช็คอิน)
    let regDay: string | null = null;
    let basis: RegBasis = "form";
    // กลุ่มที่มีงานวันเดียว (Roblox = 13) ถือว่าลงทะเบียนวันของกลุ่มเสมอ แม้ฟอร์มจะระบุวันอื่น (ไม่มีรายการ Roblox ในวันอื่น)
    if (gids.some((x) => eventDay.has(x))) { regDay = eventDay.get(gids.find((x) => eventDay.has(x))!)!; basis = b !== "none" && b.slice(0, 10) === regDay ? "form" : "group"; }
    else if (b !== "none") regDay = b.slice(0, 10);
    else if (ciDay) { regDay = ciDay; basis = "checkin"; }
    else if (todayBkk < LAST_EVENT_DAY) { regDay = LAST_EVENT_DAY; basis = "assumed"; }
    regDayOf[p.id] = regDay;
    if (regDay) { daySet.add(regDay); regByDay[regDay] = (regByDay[regDay] ?? 0) + 1; ((regBasis[regDay] ??= { form: 0, checkin: 0, group: 0, assumed: 0 })[basis])++; } else regUnknown++; // นับคนไม่ซ้ำ
    for (const gid of gids) {
      (out[gid] ??= { byDay: {}, unknown: 0 });
      if (regDay) { daySet.add(regDay); cell(gid, regDay).registered++; } else out[gid].unknown++;
      if (ciDay) { daySet.add(ciDay); cell(gid, ciDay).checkedIn++; }
    }
  }
  // รวมเช็คอินต่อวันเฉพาะกลุ่มที่ "มีลงทะเบียนวันนั้น" (เช่น Roblox ลงทะเบียนวันที่ 13 จึงไม่นับคนที่มาเดินงานวันที่ 12) นับคนไม่ซ้ำแม้อยู่หลายกลุ่ม
  const shownTotal: Record<string, number> = {};
  for (const p of (ps.data ?? []) as { id: string }[]) {
    const d = inDay.get(p.id);
    if (!d) continue;
    const gids = gOf.get(p.id) ?? ["none"];
    if (gids.some((gid) => (out[gid]?.byDay[d]?.registered ?? 0) > 0)) shownTotal[d] = (shownTotal[d] ?? 0) + 1;
  }
  // เช็คอินงานของกลุ่ม (ตาราง group_checkins) แยกวัน: กลุ่ม → วัน → จำนวนคน
  const groupCk: Record<string, Record<string, number>> = {};
  const totalByDay: Record<string, number> = {};
  for (const d of inDay.values()) { daySet.add(d); totalByDay[d] = (totalByDay[d] ?? 0) + 1; } // เช็คอินงาน Open House ต่อวัน (นับคนไม่ซ้ำ)
  for (const r of gck) { const d = bkk(r.checked_in_at); daySet.add(d); (groupCk[r.group_id] ??= {})[d] = ((groupCk[r.group_id] ??= {})[d] ?? 0) + 1; }
  return { days: [...daySet].sort(), groups: out, groupCk, totalByDay, regByDay, regBasis, regUnknown, shownTotal, regDayOf };
}
