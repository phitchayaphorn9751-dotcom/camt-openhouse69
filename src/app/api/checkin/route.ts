import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { codeCandidates, verifyPayload } from "@/lib/code";

type Result =
  | { status: "ok" | "duplicate"; name: string; code: string; school: string | null; source: string; at: string; slot: string | null; slotKey: string | null }
  | { status: "invalid" | "notfound" };

/** เช็คอินด้วย QR (payload) หรือแมนนวล (participantId / code) — ต้องเป็นสตาฟเท่านั้น */
export async function POST(req: Request) {
  const role = await requireRole("staff");
  if (!role) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const station = typeof body.station === "string" ? body.station.slice(0, 40) : null;
  const sb = db();

  let query = sb.from("participants").select("id, code, name, school, source, extra");
  let method: "qr" | "manual" = "qr";
  if (typeof body.participantId === "string") {
    method = "manual";
    query = query.eq("id", body.participantId);
  } else if (typeof body.code === "string") {
    // กรอกรหัสเอง (สตาฟล็อกอินอยู่แล้ว จึงไม่ต้องใช้ลายเซ็น)
    method = "manual";
    query = query.in("code", codeCandidates(body.code));
  } else if (typeof body.payload === "string") {
    const code = verifyPayload(body.payload);
    if (!code) return NextResponse.json<Result>({ status: "invalid" });
    query = query.eq("code", code);
  } else {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  // เช็คอินจากรายชื่อ (รู้ id อยู่แล้ว): ค้นข้อมูลกับบันทึกเช็คอินพร้อมกัน ประหยัดไปหนึ่งรอบ
  const byId = typeof body.participantId === "string" ? (body.participantId as string) : null;
  const insertFor = (pid: string) => sb.from("checkins").insert({ participant_id: pid, station, staff: role, method }).select("checked_in_at").single();
  const [{ data: p }, early] = await Promise.all([query.maybeSingle(), byId ? insertFor(byId) : Promise.resolve(null)]);
  if (!p) return NextResponse.json<Result>({ status: "notfound" });

  const x = (p.extra ?? {}) as { slot?: string; slotKey?: string };
  const info = { name: p.name, code: p.code, school: p.school, source: p.source, slot: x.slot ?? null, slotKey: x.slotKey ?? null };
  const { data: ins, error } = early ?? (await insertFor(p.id));

  if (!error) return NextResponse.json<Result>({ status: "ok", ...info, at: ins.checked_in_at });

  if (error.code === "23505") {
    const { data: prev } = await sb.from("checkins").select("checked_in_at").eq("participant_id", p.id).single();
    return NextResponse.json<Result>({ status: "duplicate", ...info, at: prev?.checked_in_at ?? "" });
  }
  return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
}

/** ยกเลิกการเช็คอิน (กดผิด/แก้สถานะเป็น "ขาด") — เฉพาะแอดมิน */
export async function DELETE(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.participantId !== "string") return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { error } = await db().from("checkins").delete().eq("participant_id", body.participantId);
  if (error) return NextResponse.json({ error: "ยกเลิกไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** ประวัติการเช็คอินของวันนี้ (เวลาไทย) เรียงล่าสุดก่อน */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit") ?? 20), 100);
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
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });
  const total = count ?? 0;
  return NextResponse.json({ rows: data ?? [], total, morning: morning ?? 0, afternoon: Math.max(total - (morning ?? 0), 0) });
}
