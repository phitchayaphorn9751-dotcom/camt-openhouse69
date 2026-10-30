import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { bust } from "@/lib/memo";
import { surveySchema } from "@/lib/survey";
import { getSurvey } from "@/lib/survey-server";

export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(await getSurvey());
}

/** บันทึกแบบประเมิน (เฉพาะแอดมิน) */
export async function PUT(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = surveySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลแบบประเมินไม่ถูกต้อง" }, { status: 400 });
  const s = parsed.data;

  const ids = new Set<string>();
  for (const q of s.questions) {
    if (ids.has(q.id)) return NextResponse.json({ error: "รหัสคำถามซ้ำ" }, { status: 400 });
    ids.add(q.id);
    if ((q.type === "single" || q.type === "multi") && (q.options?.length ?? 0) < 2) {
      return NextResponse.json({ error: `ข้อ “${q.label}” ต้องมีตัวเลือกอย่างน้อย 2 ข้อ` }, { status: 400 });
    }
  }
  if (s.enabled && s.questions.length === 0) return NextResponse.json({ error: "ต้องมีคำถามอย่างน้อย 1 ข้อก่อนเปิดใช้งาน" }, { status: 400 });

  const { error } = await db().from("settings").upsert({ key: "survey", value: s });
  bust("settings:survey");
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json(s);
}
