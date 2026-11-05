import { NextResponse } from "next/server";
import { z } from "zod";
import { getMe } from "@/lib/me";
import { verifyQueueToken } from "@/lib/code";
import { BRANCH_IDS, getMyQueue, issueTicket, transition } from "@/lib/queue";

export const dynamic = "force-dynamic";

/** สถานะคิวของฉัน (ใช้โพลล์สั้น ๆ บนหน้า /my) */
export async function GET() {
  const me = await getMe();
  if (!me?.participant) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await getMyQueue(me.participant.id), { headers: { "Cache-Control": "no-store" } });
}

/** น้องรับคิวด้วยโทเค็นจาก QR (POST) / ยกเลิกหรือคืนเข้าคิวของตัวเอง (PATCH): ต้องล็อกอิน Google */
export async function POST(req: Request) {
  const me = await getMe();
  if (!me?.participant) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  // รับคิวได้ต่อเมื่อสแกน QR หน้างาน (โทเค็นมีลายเซ็น) แล้วเลือกสาขา
  const body = z.object({ token: z.string().max(80), branch: z.string().max(10) }).safeParse(await req.json().catch(() => null));
  if (!body.success || !verifyQueueToken(body.data.token)) return NextResponse.json({ error: "QR รับคิวไม่ถูกต้อง กรุณาสแกน QR รับคิวที่หน้างานอีกครั้ง" }, { status: 400 });
  const branch = body.data.branch;
  if (!BRANCH_IDS.includes(branch)) return NextResponse.json({ error: "กรุณาเลือกสาขา" }, { status: 400 });
  const r = await issueTicket(me.participant.id, branch);
  return r.ok ? NextResponse.json({ ok: true, branch }) : NextResponse.json({ error: r.error }, { status: r.status });
}

export async function PATCH(req: Request) {
  const me = await getMe();
  if (!me?.participant) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  const body = z.object({ id: z.string().uuid(), action: z.enum(["cancel", "requeue"]) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
  const r = await transition(body.data.id, body.data.action, me.participant.id);
  return r.ok ? NextResponse.json({ ok: true, message: r.data.message }) : NextResponse.json({ error: r.error }, { status: r.status });
}
