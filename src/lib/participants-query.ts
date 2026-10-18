import { db } from "@/lib/db";

type Extra = { level?: string; grade?: string; province?: string; slot?: string; slotKey?: string; survey?: unknown; reward?: { at?: string }; mail?: { sentAt?: string } };
export type ParticipantRow = Record<string, unknown> & {
  id: string; code: string; name: string; email: string | null; phone: string | null; school: string | null; source: string; created_at: string;
  province: string | null; level: string | null; grade: string | null; slot: string | null; slotKey: string | null;
  surveyDone: boolean; rewardClaimedAt: string | null; mailSentAt: string | null; checkedInAt: string | null;
};
export type SlotMeta = { key: string; label: string; count: number };

/** ค้นหาผู้สมัคร (ชื่อ/เบอร์/อีเมล/รหัส/โรงเรียน) พร้อมสถานะเช็คอิน กรองตามรอบเวลาได้ ใช้ทั้งใน API และตอนเรนเดอร์หน้า (ไม่ต้องรอดึงซ้ำฝั่งไคลเอนต์) */
export async function queryParticipants(o: { q?: string; filter?: string; slot?: string; limit?: number; wantSlots?: boolean }): Promise<{ rows: ParticipantRow[]; slots?: SlotMeta[] }> {
  const q = (o.q ?? "").trim().replace(/[,()%*]/g, " ");
  const filter = o.filter ?? "all"; // all | form | walkin | in | out
  const slot = o.slot ?? "";
  const limit = Math.min(o.limit ?? 30, 1000);
  const wantSlots = !!o.wantSlots;
  const sb = db();

  let query = sb
    .from("participants")
    .select("id, code, name, email, phone, school, source, created_at, extra, checkins(checked_in_at, method)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (q) {
    query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,code.ilike.%${q}%,school.ilike.%${q}%`);
  }
  if (filter === "form" || filter === "walkin") query = query.eq("source", filter);
  if (slot) query = query.eq("extra->>slotKey", slot);

  // รายการรอบเวลา (ทุกคน) ดึงพร้อมกับรายชื่อ ไม่รอกัน
  const slotsQuery = wantSlots ? sb.from("participants").select("extra").limit(20000) : null;
  const [{ data, error }, slotsRes] = await Promise.all([query, slotsQuery ?? Promise.resolve({ data: null })]);
  if (error) throw new Error("query failed");

  let rows = (data ?? []).map((r) => {
    const c = Array.isArray(r.checkins) ? r.checkins[0] : r.checkins;
    const x = (r.extra ?? {}) as Extra;
    const rest: Record<string, unknown> = { ...r };
    delete rest.checkins;
    delete rest.extra;
    return { ...rest, province: x.province ?? null, level: x.level ?? null, grade: x.grade ?? null, slot: x.slot ?? null, slotKey: x.slotKey ?? null, surveyDone: !!x.survey, rewardClaimedAt: x.reward?.at ?? null, mailSentAt: x.mail?.sentAt ?? null, checkedInAt: c?.checked_in_at ?? null };
  });
  if (filter === "in") rows = rows.filter((r) => r.checkedInAt);
  if (filter === "out") rows = rows.filter((r) => !r.checkedInAt);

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