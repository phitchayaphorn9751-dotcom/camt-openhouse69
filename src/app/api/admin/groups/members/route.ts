import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * จัดสมาชิกกลุ่มทีละหลายคน (แอดมิน): add = เพิ่มเข้ากลุ่ม · remove = นำออกจากกลุ่ม · set = ให้อยู่กลุ่มนี้กลุ่มเดียว (ย้าย)
 * คนเดียวอยู่ได้หลายกลุ่ม จึงใช้ add เป็นหลัก
 */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = z.object({ ids: z.array(z.string().uuid()).min(1).max(1000), groupId: z.string().uuid(), action: z.enum(["add", "remove", "set"]) }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const { ids, groupId, action } = b.data;
  const sb = db();
  const { data: g } = await sb.from("user_groups").select("id").eq("id", groupId).maybeSingle();
  if (!g) return NextResponse.json({ error: "ไม่พบกลุ่มนี้" }, { status: 404 });

  if (action === "remove") {
    const { error } = await sb.from("participant_groups").delete().eq("group_id", groupId).in("participant_id", ids);
    return error ? NextResponse.json({ error: "ทำรายการไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true, count: ids.length });
  }
  if (action === "set") {
    const { error: e0 } = await sb.from("participant_groups").delete().neq("group_id", groupId).in("participant_id", ids);
    if (e0) return NextResponse.json({ error: "ทำรายการไม่สำเร็จ" }, { status: 500 });
  }
  const { error } = await sb.from("participant_groups").upsert(ids.map((participant_id) => ({ participant_id, group_id: groupId })), { onConflict: "participant_id,group_id", ignoreDuplicates: true });
  return error ? NextResponse.json({ error: "ทำรายการไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true, count: ids.length });
}
