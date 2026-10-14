import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { generateCode } from "@/lib/code";
import { emailKey } from "@/lib/email";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\-\s]{9,15}$/),
  email: z.union([z.literal(""), z.email().max(200)]).optional(),
  school: z.string().trim().max(160).optional(),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // honeypot สำหรับบอท
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "กรุณากรอกข้อมูลให้ครบถ้วนและถูกต้อง" }, { status: 400 });
  }
  const d = parsed.data;
  const sb = db();

  const { data: open } = await sb.from("settings").select("value").eq("key", "walkin_open").maybeSingle();
  if (open && open.value === false) {
    return NextResponse.json({ error: "ขณะนี้ปิดรับลงทะเบียนหน้างาน" }, { status: 403 });
  }

  const email = d.email?.toLowerCase() || null;
  const key = email ? emailKey(email) : null;
  const phone = d.phone.replace(/[\s-]/g, "");

  // กันสมัครซ้ำ: ถ้ามีอีเมลหรือเบอร์นี้แล้ว คืน QR เดิม
  const filters = [`phone.eq.${phone}`];
  if (key) filters.push(`email_key.eq.${key}`);
  const { data: existing } = await sb.from("participants").select("code").or(filters.join(",")).limit(1);
  if (existing && existing.length > 0) {
    return NextResponse.json({ code: existing[0].code, existing: true });
  }

  for (let i = 0; i < 5; i++) {
    const code = generateCode();
    const { error } = await sb.from("participants").insert({
      code, name: d.name, email, email_key: key, phone, school: d.school || null, source: "walkin",
    });
    if (!error) return NextResponse.json({ code });
    if (error.code !== "23505") break; // ชนรหัสซ้ำ → สุ่มใหม่ ส่วน error อื่นหยุด
  }
  return NextResponse.json({ error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
}
