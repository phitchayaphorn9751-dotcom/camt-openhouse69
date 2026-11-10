import { db } from "@/lib/db";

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
  const { data } = await sb.from("participant_groups").select("group_id, participants!inner(checkins(id))").limit(50000);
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
  const { data, error } = await db().from("participant_groups").select("participant_id, participants!inner(checkins(id))").limit(50000);
  if (error) return { people: 0, checked: 0 };
  const seen = new Map<string, boolean>();
  for (const row of (data ?? []) as unknown as { participant_id: string; participants: { checkins: unknown } | { checkins: unknown }[] }[]) {
    const p = Array.isArray(row.participants) ? row.participants[0] : row.participants;
    const ck = p?.checkins;
    seen.set(row.participant_id, Array.isArray(ck) ? ck.length > 0 : !!ck);
  }
  return { people: seen.size, checked: [...seen.values()].filter(Boolean).length };
}
