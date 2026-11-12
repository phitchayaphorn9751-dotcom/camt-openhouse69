import { fetchAll } from "@/lib/fetch-all";
import { db } from "@/lib/db";

type Extra = { level?: string; grade?: string; province?: string; slot?: string; slotKey?: string; survey?: unknown; reward?: { at?: string }; mail?: { sentAt?: string } };
export type ParticipantRow = Record<string, unknown> & {
  id: string; code: string; name: string; email: string | null; phone: string | null; school: string | null; source: string; created_at: string;
  province: string | null; level: string | null; grade: string | null; slot: string | null; slotKey: string | null;
  surveyDone: boolean; rewardClaimedAt: string | null; mailSentAt: string | null; checkedInAt: string | null;
  groupIds: string[];
};
export type SlotMeta = { key: string; label: string; count: number };

/** ค้นหาผู้สมัคร (ชื่อ/เบอร์/อีเมล/รหัส/โรงเรียน) พร้อมสถานะเช็คอิน กรองตามรอบเวลาได้ ใช้ทั้งใน API และตอนเรนเดอร์หน้า (ไม่ต้องรอดึงซ้ำฝั่งไคลเอนต์) */
export async function queryParticipants(o: { q?: string; filter?: string; slot?: string; group?: string; limit?: number; wantSlots?: boolean }): Promise<{ rows: ParticipantRow[]; slots?: SlotMeta[] }> {
  const q = (o.q ?? "").trim().replace(/[,()%*]/g, " ");
  const filter = o.filter ?? "all"; // all | form | walkin | in | out
  const slot = o.slot ?? "";
  const group = o.group ?? ""; // "" = ทุกกลุ่ม · "none" = ไม่มีกลุ่ม · อื่น ๆ = id กลุ่ม
  const limit = Math.min(o.limit ?? 30, 1000);
  const wantSlots = !!o.wantSlots;
  const sb = db();

  const build = (withGroups: boolean) => {
    const filterByGroup = withGroups && group && group !== "none";
    let query = sb
      .from("participants")
      // select ประกอบแบบไดนามิก (มีกลุ่มหรือไม่) จึงบอกชนิดผลลัพธ์แบบกว้างเอง
      .select(`id, code, name, email, phone, school, source, created_at, extra, checkins(checked_in_at, method)${withGroups ? ", pg:participant_groups(group_id)" : ""}${filterByGroup ? ", pgf:participant_groups!inner(group_id)" : ""}` as "*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (q) {
      query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,code.ilike.%${q}%,school.ilike.%${q}%`);
    }
    if (filter === "form" || filter === "walkin") query = query.eq("source", filter);
    if (slot) query = query.eq("extra->>slotKey", slot);
    if (filterByGroup) query = query.eq("pgf.group_id", group);
    return query;
  };

  // รายการรอบเวลา (ทุกคน) ดึงพร้อมกับรายชื่อ ไม่รอกัน
  const slotsQuery = wantSlots ? fetchAll(() => sb.from("participants").select("extra").order("id")) : null;
  const [first, slotsRes] = await Promise.all([build(true), slotsQuery ?? Promise.resolve({ data: null })]);
  let { data, error } = first;
  // ยังไม่ได้รัน SQL ตารางกลุ่ม → ใช้การดึงแบบเดิมที่ไม่มีกลุ่ม (เว็บยังทำงานต่อได้)
  if (error) {
    const again = await build(false);
    data = again.data as typeof data; error = again.error;
  }
  if (error) throw new Error("query failed");

  let rows = (data ?? []).map((r) => {
    const c = Array.isArray(r.checkins) ? r.checkins[0] : r.checkins;
    const x = (r.extra ?? {}) as Extra;
    const rest: Record<string, unknown> = { ...r };
    const gids = ((rest.pg ?? []) as { group_id: string }[]).map((g) => g.group_id);
    delete rest.checkins;
    delete rest.extra;
    delete rest.pg;
    delete rest.pgf;
    return { ...rest, province: x.province ?? null, level: x.level ?? null, grade: x.grade ?? null, slot: x.slot ?? null, slotKey: x.slotKey ?? null, surveyDone: !!x.survey, rewardClaimedAt: x.reward?.at ?? null, mailSentAt: x.mail?.sentAt ?? null, checkedInAt: c?.checked_in_at ?? null, groupIds: gids };
  });
  if (filter === "in") rows = rows.filter((r) => r.checkedInAt);
  if (filter === "out") rows = rows.filter((r) => !r.checkedInAt);
  if (group === "none") rows = rows.filter((r) => r.groupIds.length === 0);

  let slots: SlotMeta[] | undefined;
  if (wantSlots) {
    const all = slotsRes.data;
    const m = new Map<string, { label: string; count: number }>();
    for (const p of all ?? []) {
      const x = (p.extra ?? {}) as Extra;
      if (!x.slotKey) continue;
      const cur = m.get(x.slotKey) ?? { label: x.slot ?? x.slotKey, count: 0 };
      cur.count++;
      m.set(x.slotKey, cur);
    }
    slots = [...m].sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => ({ key, ...v }));
  }
  return { rows: rows as ParticipantRow[], slots };
}