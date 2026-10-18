import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEFAULT_TEMPLATE, mergeTemplate } from "@/lib/mail";
import { getMailTemplate } from "@/lib/mail-template";

/** อ่านข้อความอีเมลปัจจุบัน + ค่าเริ่มต้น */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ template: await getMailTemplate(), defaults: DEFAULT_TEMPLATE });
}

/** บันทึกข้อความอีเมล (ช่องว่าง = ใช้ค่าเริ่มต้น) ส่ง {reset:true} เพื่อล้างกลับค่าเริ่มต้น */
export async function PUT(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body?.reset === true) {
    const { error } = await db().from("settings").delete().eq("key", "mail_template");
    if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
    return NextResponse.json({ template: DEFAULT_TEMPLATE });
  }
  const template = mergeTemplate(body?.template);
  const { error } = await db().from("settings").upsert({ key: "mail_template", value: template });
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ template });
}
