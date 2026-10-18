import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { generateCode } from "@/lib/code";
import { adminParticipantSchema, toRow } from "@/lib/participant-admin";

type Extra = { level?: string; grade?: string; province?: string; slot?: string; slotKey?: string; survey?: unknown; reward?: { at?: string }; mail?: { sentAt?: string } };

/** ค้นหาผู้สมัคร (ชื่อ/เบอร์/อีเมล/รหัส/โรงเรียน) พร้อมสถานะเช็คอิน กรองตามรอบเวลาได้ และส่งรายการรอบเวลาทั้งหมดกลับไปด้วย */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().replace(/[,()%*]/g, " ");
  const filter = url.searchParams.get("filter") ?? "all"; // all | form | walkin | in | out
  const slot = url.searchParams.get("slot") ?? "";
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 30), 1000);
  const wantSlots = url.searchParams.get("slots") === "1";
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
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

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

  let slots: { key: string; label: string; count: number }[] | undefined;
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
  return NextResponse.json({ rows, slots });
}

/** แอดมินเพิ่มผู้เข้าร่วมเอง (ที่มา = admin) */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = adminParticipantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" }, { status: 400 });

  const sb = db();
  const row = toRow(parsed.data);
  if (row.email_key) {
    const { data: dup } = await sb.from("participants").select("id").eq("email_key", row.email_key).limit(1);
    if (dup && dup.length > 0) return NextResponse.json({ error: "อีเมลนี้มีผู้เข้าร่วมอยู่แล้ว" }, { status: 409 });
  }
  for (let i = 0; i < 5; i++) {
    const code = generateCode();
    const { error } = await sb.from("participants").insert({ ...row, code, source: "admin" });
    if (!error) return NextResponse.json({ ok: true, code });
    if (error.code !== "23505") break; // ชนรหัสซ้ำ → สุ่มใหม่
  }
  return NextResponse.json({ error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
}
