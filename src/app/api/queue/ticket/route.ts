import { NextResponse } from "next/server";
import { z } from "zod";
import { getMe } from "@/lib/me";
import { getMyQueue, issueTicket, transition } from "@/lib/queue";

export const dynamic = "force-dynamic";

/** สถานะคิวของฉัน (ใช้โพลล์สั้น ๆ บนหน้า /my) */
export async function GET() {
  const me = await getMe();
  if (!me?.participant) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await getMyQueue(me.participant.id), { headers: { "Cache-Control": "no-store" } });
}

/** น้องรับคิว (POST) / ยกเลิกหรือคืนเข้าคิวของตัวเอง (PATCH): ต้องล็อกอิน Google */
export async function POST(req: Request) {
  const me = await getMe();
  if (!me?.participant) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  const body = z.object({ branch: z.string() }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "กรุณาเลือกสาขา" }, { status: 400 });
  const r = await issueTicket(me.participant.id, body.data.branch);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
}

export async function PATCH(req: Request) {
  const me = await getMe();
  if (!me?.participant) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  const body = z.object({ id: z.string().uuid(), action: z.enum(["cancel", "requeue"]) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
  const r = await transition(body.data.id, body.data.action, me.participant.id);
  return r.ok ? NextResponse.json({ ok: true, message: r.data.message }) : NextResponse.json({ error: r.error }, { status: r.status });
}
