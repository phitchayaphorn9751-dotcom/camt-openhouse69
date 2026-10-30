import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAny } from "@/lib/auth";
import { claimDesk } from "@/lib/queue";

/** รุ่นพี่จับจองโต๊ะให้เครื่องตัวเอง (ถาวร ปล่อยได้เฉพาะแอดมิน) */
export async function POST(req: Request) {
  if (!(await requireAny("advisor"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = z.object({ desk: z.string().max(20), device: z.string().regex(/^[\w-]{8,64}$/) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
  const r = await claimDesk(body.data.desk, body.data.device);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
}
