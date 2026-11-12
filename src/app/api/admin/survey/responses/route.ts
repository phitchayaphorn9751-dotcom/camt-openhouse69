import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { requireRole } from "@/lib/auth";

const body = z.union([z.object({ id: z.string().min(1).max(64) }), z.object({ all: z.literal(true) })]);

/** ลบคำตอบแบบประเมิน (เฉพาะแอดมิน): รายคน หรือทั้งหมด — ผู้ที่ถูกลบต้องทำแบบประเมินใหม่เพื่อรับสิทธิ์ลุ้นรางวัล */
export async function DELETE(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });

  const sb = db();
  const one = "id" in parsed.data ? parsed.data.id : null;
  const { data, error } = await fetchAll(() => {
    const q = sb.from("participants").select("id, extra").not("extra->survey", "is", null).order("id");
    return one ? q.eq("id", one) : q;
  });
  if (error) return NextResponse.json({ error: "อ่านข้อมูลไม่สำเร็จ" }, { status: 500 });

  let removed = 0;
  const rows = data ?? [];
  for (let i = 0; i < rows.length; i += 20) {
    await Promise.all(rows.slice(i, i + 20).map(async (p) => {
      const extra = { ...((p.extra ?? {}) as Record<string, unknown>) };
      delete extra.survey;
      const { error: e } = await sb.from("participants").update({ extra }).eq("id", p.id);
      if (!e) removed++;
    }));
  }
  return NextResponse.json({ ok: true, removed });
}
