import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEFAULT_TEMPLATE, mergeTemplate } from "@/lib/mail";
import { getMailTemplate, hasGroupTemplate } from "@/lib/mail-template";

const gid = (req: Request) => { const g = new URL(req.url).searchParams.get("group"); return g && /^[0-9a-f-]{36}$/i.test(g) ? g : undefined; };

/** อ่านข้อความอีเมลปัจจุบัน + ค่าเริ่มต้น */
export async function GET(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const g = gid(req);
  return NextResponse.json({ template: await getMailTemplate(g), defaults: DEFAULT_TEMPLATE, custom: g ? await hasGroupTemplate(g) : undefined });
}

/** บันทึกข้อความอีเมล (ช่องว่าง = ใช้ค่าเริ่มต้น) ส่ง {reset:true} เพื่อล้างกลับค่าเริ่มต้น */
export async function PUT(req: Request) {
  const g = gid(req);
  const key = g ? `mail_template:${g}` : "mail_template";
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body?.reset === true) {
    const { error } = await db().from("settings").delete().eq("key", key);
    if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
    return NextResponse.json({ template: g ? await getMailTemplate() : DEFAULT_TEMPLATE });
  }
  const template = mergeTemplate(body?.template);
  const { error } = await db().from("settings").upsert({ key, value: template });
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ template });
}
