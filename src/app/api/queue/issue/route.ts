import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAny } from "@/lib/auth";
import { issueTicket, ticketCode } from "@/lib/queue";

/** เจ้าหน้าที่ออกคิวแทนน้อง (ต้องเช็คอินแล้วและไม่มีคิวค้าง) — เฉพาะแอดมินหรือเจ้าหน้าที่เรียกคิว */
export async function POST(req: Request) {
  if (!(await requireAny("caller"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = z.object({ participantId: z.string().min(1).max(64), branch: z.string().min(1).max(20) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "กรุณาเลือกน้องและสาขา" }, { status: 400 });
  const r = await issueTicket(body.data.participantId, body.data.branch);
  return r.ok
    ? NextResponse.json({ ok: true, id: r.data.id, code: ticketCode(r.data.branch, r.data.num) })
    : NextResponse.json({ error: r.error }, { status: r.status });
}
