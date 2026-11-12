import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAny, type Role } from "@/lib/auth";
import { requestNext, transition, type Action } from "@/lib/queue";

// ใครทำอะไรได้: โต๊ะ (advisor) ขอคิว/เริ่ม/จบ/คืน · จุดเรียก (caller) ประกาศ/เรียกซ้ำ · ทั้งสองฝั่งข้าม/คืนเข้าคิวได้ · admin ทำได้ทุกอย่าง
const ALLOW: Record<Action, Role[]> = {
  next: ["advisor"], start: ["advisor"], finish: ["advisor"], unassign: ["advisor"],
  announce: ["caller"], repeat: ["caller"], void: ["caller"],
  skip: ["advisor", "caller"], requeue: ["advisor", "caller"], cancel: [],
};

const schema = z.object({
  action: z.enum(["next", "announce", "repeat", "start", "finish", "skip", "unassign", "requeue", "cancel", "void"]),
  id: z.string().uuid().optional(),
  desk: z.string().max(20).optional(),
  device: z.string().regex(/^[\w-]{8,64}$/).optional(),
});

export async function POST(req: Request) {
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
  const { action, id, desk, device } = body.data;
  if (!(await requireAny(...ALLOW[action]))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (action === "next") {
    if (!desk) return NextResponse.json({ error: "กรุณาเลือกโต๊ะ" }, { status: 400 });
    const r = await requestNext(desk, device);
    return r.ok ? NextResponse.json({ ok: true, message: r.data.message }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  if (!id) return NextResponse.json({ error: "ไม่พบคิว" }, { status: 400 });
  const r = await transition(id, action);
  return r.ok ? NextResponse.json({ ok: true, message: r.data.message }) : NextResponse.json({ error: r.error }, { status: r.status });
}
