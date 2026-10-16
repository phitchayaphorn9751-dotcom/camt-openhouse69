import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { generateCode } from "@/lib/code";
import { emailKey } from "@/lib/email";
import { slotKey } from "@/lib/slot";

const row = z.object({
  i: z.number().int().optional(), // เลขแถวในไฟล์ (ใช้รายงานข้อผิดพลาด)
  name: z.string().trim().min(1).max(160),
  email: z.email().max(200),
  phone: z.string().trim().max(30).optional().default(""),
  school: z.string().trim().max(200).optional().default(""),
  province: z.string().trim().max(60).optional().default(""),
  slot: z.string().trim().max(120).optional().default(""),
  level: z.string().trim().max(60).optional().default(""),
  grade: z.string().trim().max(40).optional().default(""),
  form: z.record(z.string().max(100), z.string().max(300)).optional(),
});
const body = z.object({ rows: z.array(z.unknown()).max(300), updateExisting: z.boolean().default(true) });

type Parsed = z.infer<typeof row>;
const phoneOf = (p: string) => {
  const d = p.replace(/[^0-9+]/g, "");
  return /^[6-9]\d{8}$/.test(d) ? `0${d}` : d; // Google Sheets มักตัดเลข 0 หน้าเบอร์
};

/** นำเข้าผู้สมัครจาก Google Form เป็นชุดๆ (อีเมลเดิม = อัปเดต ไม่สร้างซ้ำ) — เฉพาะแอดมิน */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const errors: { i?: number; reason: string }[] = [];
  const items: { i?: number; status: "created" | "updated" | "unchanged" | "error"; code?: string; reason?: string }[] = [];
  const byKey = new Map<string, Parsed>(); // อีเมลซ้ำในชุดเดียวกัน: แถวหลังชนะ
  for (const raw of parsed.data.rows) {
    const r = row.safeParse(raw);
    const i = (raw as { i?: number })?.i;
    if (!r.success) { errors.push({ i, reason: "ข้อมูลไม่ครบหรืออีเมลไม่ถูกต้อง" }); items.push({ i, status: "error", reason: "ข้อมูลไม่ครบหรืออีเมลไม่ถูกต้อง" }); continue; }
    byKey.set(emailKey(r.data.email), r.data);
  }

  const sb = db();
  const keys = [...byKey.keys()];
  const { data: existing, error: e1 } = keys.length
    ? await sb.from("participants").select("id, code, email_key, extra").in("email_key", keys)
    : { data: [], error: null };
  if (e1) return NextResponse.json({ error: "query failed" }, { status: 500 });
  const have = new Map((existing ?? []).map((p) => [p.email_key as string, p]));

  const extraOf = (r: Parsed, base: Record<string, unknown> = {}) => ({
    ...base,
    ...(r.level ? { level: r.level } : {}),
    ...(r.grade ? { grade: r.grade } : {}),
    ...(r.province ? { province: r.province } : {}),
    ...(r.slot ? { slot: r.slot, ...(slotKey(r.slot) ? { slotKey: slotKey(r.slot) } : {}) } : {}),
    ...(r.form && Object.keys(r.form).length ? { form: r.form } : {}),
  });

  let created = 0, updated = 0, unchanged = 0;

  const cur0 = (k: string) => (have.get(k)?.code as string | undefined);

  // อัปเดตคนที่มีอยู่แล้ว (เฉพาะค่าที่ไม่ว่าง)
  const toUpdate = [...byKey].filter(([k]) => have.has(k));
  for (const [k, r] of toUpdate) {
    if (!parsed.data.updateExisting) { unchanged++; items.push({ i: r.i, status: "unchanged", code: cur0(k) }); continue; }
    const cur = have.get(k)!;
    const patch: Record<string, unknown> = { name: r.name, extra: extraOf(r, (cur.extra ?? {}) as Record<string, unknown>) };
    if (r.phone) patch.phone = phoneOf(r.phone);
    if (r.school) patch.school = r.school;
    const { error } = await sb.from("participants").update(patch).eq("id", cur.id);
    if (error) { errors.push({ i: r.i, reason: "อัปเดตไม่สำเร็จ" }); items.push({ i: r.i, status: "error", reason: "อัปเดตไม่สำเร็จ" }); }
    else { updated++; items.push({ i: r.i, status: "updated", code: cur.code as string }); }
  }

  // สร้างคนใหม่
  const fresh = [...byKey].filter(([k]) => !have.has(k));
  const used = new Set<string>();
  const mk = (k: string, r: Parsed) => {
    let code = generateCode();
    while (used.has(code)) code = generateCode();
    used.add(code);
    return {
      code, name: r.name, email: r.email.toLowerCase(), email_key: k, phone: r.phone ? phoneOf(r.phone) : null,
      school: r.school || null, source: "form", extra: extraOf(r),
    };
  };
  if (fresh.length) {
    const rows = fresh.map(([k, r]) => mk(k, r));
    const { error } = await sb.from("participants").insert(rows);
    if (!error) {
      created = rows.length;
      fresh.forEach(([, r], idx) => items.push({ i: r.i, status: "created", code: rows[idx].code }));
    } else {
      // รหัสชนหรือมีข้อมูลซ้ำ: ลงทีละแถวและสุ่มรหัสใหม่เมื่อชน
      for (const [k, r] of fresh) {
        let ok = false;
        let usedCode = "";
        for (let t = 0; t < 4 && !ok; t++) {
          const row = mk(k, r);
          usedCode = row.code;
          const { error: e } = await sb.from("participants").insert(row);
          if (!e) ok = true;
          else if (e.code !== "23505") break;
        }
        if (ok) { created++; items.push({ i: r.i, status: "created", code: usedCode }); }
        else { errors.push({ i: r.i, reason: "บันทึกไม่สำเร็จ (อาจมีอีเมลซ้ำ)" }); items.push({ i: r.i, status: "error", reason: "บันทึกไม่สำเร็จ (อาจมีอีเมลซ้ำ)" }); }
      }
    }
  }
  return NextResponse.json({ created, updated, unchanged, errors, items });
}
