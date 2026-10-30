import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { generateCode } from "@/lib/code";
import { emailKey } from "@/lib/email";
import { BRANCH_IDS } from "@/lib/queue";
import { SLOT_OPTIONS, slotKey } from "@/lib/slot";
import { authClient } from "@/lib/supabase-server";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^[0-9+\-\s]{9,15}$/),
  school: z.string().trim().min(2).max(160),
  province: z.string().trim().max(60).optional(),
  slot: z.string().refine((v) => SLOT_OPTIONS.includes(v), "รอบเวลาไม่ถูกต้อง"),
  level: z.string().trim().min(1).max(40),
  grade: z.string().trim().max(20).optional(),
  interests: z.array(z.string().refine((v) => BRANCH_IDS.includes(v))).max(5).optional(),
  consent: z.literal(true),
  website: z.string().max(0).optional(), // honeypot สำหรับบอท
});

/** ลงทะเบียนหน้างาน: ต้องล็อกอิน Google และใช้อีเมลของบัญชีนั้นเท่านั้น (ไม่รับอีเมลจากฟอร์ม) */
export async function POST(req: Request) {
  const { data: { user } } = await (await authClient()).auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบด้วย Google ก่อน" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "กรุณากรอกข้อมูลให้ครบถ้วนและถูกต้อง" }, { status: 400 });
  }
  const d = parsed.data;
  const sb = db();
  const email = user.email.toLowerCase();
  const key = emailKey(email);

  // มีข้อมูลของอีเมลนี้แล้ว → ไม่สร้างซ้ำ
  const { data: existing } = await sb.from("participants").select("code").eq("email_key", key).limit(1);
  if (existing && existing.length > 0) return NextResponse.json({ code: existing[0].code, existing: true });

  const { data: open } = await sb.from("settings").select("value").eq("key", "walkin_open").maybeSingle();
  if (open && open.value === false) {
    return NextResponse.json({ error: "ขณะนี้ปิดรับลงทะเบียนหน้างาน" }, { status: 403 });
  }

  const phone = d.phone.replace(/[\s-]/g, "");
  for (let i = 0; i < 5; i++) {
    const code = generateCode();
    const { error } = await sb.from("participants").insert({
      code, name: d.name, email, email_key: key, phone, school: d.school, source: "walkin",
      extra: { level: d.level, ...(d.interests?.length ? { interests: [...new Set(d.interests)] } : {}), ...(d.grade ? { grade: d.grade } : {}), ...(d.province ? { province: d.province } : {}), slot: d.slot, ...(slotKey(d.slot) ? { slotKey: slotKey(d.slot) } : {}) },
    });
    if (!error) return NextResponse.json({ code });
    if (error.code !== "23505") break; // ชนรหัสซ้ำ → สุ่มใหม่ ส่วน error อื่นหยุด
  }
  return NextResponse.json({ error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
}
