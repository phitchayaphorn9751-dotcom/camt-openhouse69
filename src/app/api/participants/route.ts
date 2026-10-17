import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";

type Extra = { province?: string; slot?: string; slotKey?: string; survey?: unknown; reward?: { at?: string } };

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

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

  let rows = (data ?? []).map((r) => {
    const c = Array.isArray(r.checkins) ? r.checkins[0] : r.checkins;
    const x = (r.extra ?? {}) as Extra;
    const rest: Record<string, unknown> = { ...r };
    delete rest.checkins;
    delete rest.extra;
    return { ...rest, province: x.province ?? null, slot: x.slot ?? null, slotKey: x.slotKey ?? null, surveyDone: !!x.survey, rewardClaimedAt: x.reward?.at ?? null, checkedInAt: c?.checked_in_at ?? null };
  });
  if (filter === "in") rows = rows.filter((r) => r.checkedInAt);
  if (filter === "out") rows = rows.filter((r) => !r.checkedInAt);

  let slots: { key: string; label: string; count: number }[] | undefined;
  if (wantSlots) {
    const { data: all } = await sb.from("participants").select("extra").limit(20000);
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
