import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { generateCode } from "@/lib/code";
import { nameKey } from "@/lib/email";
import { adminParticipantSchema, toRow } from "@/lib/participant-admin";
import { queryParticipants } from "@/lib/participants-query";

/** ค้นหาผู้สมัคร (ชื่อ/เบอร์/อีเมล/รหัส/โรงเรียน) พร้อมสถานะเช็คอิน กรองตามรอบเวลาได้ และส่งรายการรอบเวลาทั้งหมดกลับไปด้วย */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  try {
    const r = await queryParticipants({
      q: url.searchParams.get("q") ?? "", filter: url.searchParams.get("filter") ?? "all", slot: url.searchParams.get("slot") ?? "", group: url.searchParams.get("group") ?? "",
      limit: Number(url.searchParams.get("limit") ?? 30), wantSlots: url.searchParams.get("slots") === "1",
    });
    return NextResponse.json(r);
  } catch {
    return NextResponse.json({ error: "query failed" }, { status: 500 });
  }
}

/** แอดมินเพิ่มผู้เข้าร่วมเอง (ที่มา = admin) */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = adminParticipantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" }, { status: 400 });

  const sb = db();
  const row = toRow(parsed.data);
  if (row.email_key) {
    const { data: dup } = await sb.from("participants").select("id, name").eq("email_key", row.email_key);
    if ((dup ?? []).some((d) => nameKey(d.name as string) === nameKey(row.name as string))) return NextResponse.json({ error: "มีผู้เข้าร่วมชื่อนี้ที่ใช้อีเมลนี้อยู่แล้ว" }, { status: 409 });
  }
  for (let i = 0; i < 5; i++) {
    const code = generateCode();
    const { error } = await sb.from("participants").insert({ ...row, code, source: "admin" });
    if (!error) return NextResponse.json({ ok: true, code });
    if (error.code !== "23505") break; // ชนรหัสซ้ำ → สุ่มใหม่
  }
  return NextResponse.json({ error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
}
