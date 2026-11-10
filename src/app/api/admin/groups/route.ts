import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { groupStats } from "@/lib/groups";

export const dynamic = "force-dynamic";
const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);

/** รายการกลุ่ม + จำนวนสมาชิก/เช็คอิน (แอดมินและสตาฟดูได้) */
export async function GET() {
  if (!(await requireRole("staff"))) return unauthorized();
  return NextResponse.json({ groups: await groupStats() }, { headers: { "Cache-Control": "no-store" } });
}

/** สร้างกลุ่ม */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const b = z.object({ label: z.string().trim().min(1).max(60), color }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "กรุณากรอกชื่อกลุ่ม (ไม่เกิน 60 ตัวอักษร)" }, { status: 400 });
  const sb = db();
  const { count } = await sb.from("user_groups").select("id", { count: "exact", head: true });
  const { data, error } = await sb.from("user_groups").insert({ label: b.data.label, color: b.data.color, sort: count ?? 0 }).select("id").single();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "มีกลุ่มชื่อนี้อยู่แล้ว" : "สร้างกลุ่มไม่สำเร็จ" }, { status: error.code === "23505" ? 409 : 500 });
  return NextResponse.json({ ok: true, id: data.id });
}

/** แก้ชื่อ/สี/ลำดับ */
export async function PATCH(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const b = z.object({ id: z.string().uuid(), label: z.string().trim().min(1).max(60).optional(), color: color.optional(), sort: z.number().int().min(0).max(999).optional() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const { id, ...patch } = b.data;
  if (!Object.keys(patch).length) return NextResponse.json({ error: "ไม่มีข้อมูลที่จะแก้" }, { status: 400 });
  const { error } = await db().from("user_groups").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.code === "23505" ? "มีกลุ่มชื่อนี้อยู่แล้ว" : "บันทึกไม่สำเร็จ" }, { status: error.code === "23505" ? 409 : 500 });
  return NextResponse.json({ ok: true });
}

/** ลบกลุ่ม: ลบได้เฉพาะกลุ่มที่ไม่มีสมาชิก (กันข้อมูลหาย) */
export async function DELETE(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const sb = db();
  const { count } = await sb.from("participant_groups").select("participant_id", { count: "exact", head: true }).eq("group_id", id);
  if ((count ?? 0) > 0) return NextResponse.json({ error: `ลบไม่ได้ ยังมีสมาชิก ${count} คน กรุณานำสมาชิกออกหรือย้ายก่อน` }, { status: 409 });
  const { error } = await sb.from("user_groups").delete().eq("id", id);
  return error ? NextResponse.json({ error: "ลบไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true });
}
