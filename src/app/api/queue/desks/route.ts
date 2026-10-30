import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { bustQueueOpen, releaseDesk } from "@/lib/queue";

/** แอดมินตั้งค่าโต๊ะ (จุดเรียกคิว A/B, เปิด/ปิดโต๊ะ) และเปิด/ปิดระบบคิวทั้งหมด */
export async function PATCH(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = z.union([
    z.object({ release: z.literal(true), key: z.string().max(20) }),
    z.object({ key: z.string().max(20), point: z.enum(["A", "B"]).optional(), enabled: z.boolean().optional() }),
    z.object({ queueOpen: z.boolean() }),
  ]).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
  const sb = db();
  if ("queueOpen" in body.data) {
    const { error } = await sb.from("settings").upsert({ key: "queue_open", value: body.data.queueOpen });
    bustQueueOpen();
    return error ? NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  if ("release" in body.data) { await releaseDesk(body.data.key); return NextResponse.json({ ok: true }); }
  const { key, point, enabled } = body.data;
  if (enabled === false) {
    const { data: busy } = await sb.from("queue_tickets").select("id").eq("desk_key", key).in("status", ["requested", "called", "serving"]).limit(1);
    if (busy && busy.length) return NextResponse.json({ error: "ยังมีคิวค้างอยู่ที่โต๊ะนี้ ปิดโต๊ะไม่ได้" }, { status: 409 });
  }
  const patch: Record<string, unknown> = {};
  if (point) patch.point = point;
  if (enabled !== undefined) patch.enabled = enabled;
  if (!Object.keys(patch).length) return NextResponse.json({ error: "ไม่มีข้อมูลที่จะแก้" }, { status: 400 });
  const { error } = await sb.from("queue_desks").update(patch).eq("key", key);
  return error ? NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true });
}
