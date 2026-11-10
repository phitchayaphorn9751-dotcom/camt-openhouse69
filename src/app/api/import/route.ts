import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { generateCode } from "@/lib/code";
import { cleanText } from "@/lib/csv";
import { emailKey, personKey } from "@/lib/email";
import { nameKey } from "@/lib/email";
import { ensureGroup } from "@/lib/groups";
import { slotKey } from "@/lib/slot";

// ช่องเสริมที่ยาวเกินให้ตัดทิ้งส่วนเกิน ไม่ปฏิเสธทั้งแถว (เช่น ผู้ปกครองใส่เบอร์หลายเบอร์ในช่องเดียว)
const cut = (n: number) => z.string().optional().default("").transform((v) => v.trim().slice(0, n));
const FIELD_TH: Record<string, string> = { name: "ชื่อ", email: "อีเมล", phone: "เบอร์", school: "โรงเรียน", province: "จังหวัด", slot: "รอบเวลา", level: "ระดับ", grade: "ชั้น", group: "กลุ่ม", form: "ข้อมูลเพิ่มเติม" };

// ล้างอักขระซ่อนในทุกช่อง (กันไฟล์ที่ผ่านมือ Excel/Sheets มา) ก่อนตรวจข้อมูล
const cleanRaw = (raw: unknown): unknown => {
  if (!raw || typeof raw !== "object") return raw;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    o[k] = typeof v === "string" ? cleanText(v) : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([a, b]) => [cleanText(a), typeof b === "string" ? cleanText(b) : b])) : v;
  }
  return o;
};

const row = z.object({
  i: z.number().int().optional(), // เลขแถวในไฟล์ (ใช้รายงานข้อผิดพลาด)
  name: z.string().trim().min(1).max(160),
  email: z.email().max(200),
  phone: cut(30),
  school: cut(200),
  province: cut(60),
  slot: cut(120),
  level: cut(60),
  grade: cut(40),
  form: z.record(z.string(), z.string()).optional().transform((f) => f && Object.fromEntries(Object.entries(f).slice(0, 60).map(([k, v]) => [k.slice(0, 100), v.slice(0, 300)]))),
  group: cut(60), // ชื่อกลุ่มจากคอลัมน์ในไฟล์ (ถ้าจับคู่ไว้)
});
const body = z.object({
  rows: z.array(z.unknown()).max(300), updateExisting: z.boolean().default(true),
  groupId: z.string().uuid().optional(), // นำเข้าทั้งชุดเข้ากลุ่มที่มีอยู่
  groupName: z.string().trim().max(60).optional(), // หรือระบุชื่อกลุ่ม (ไม่มี = สร้างใหม่)
});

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
  const items: { i?: number; status: "created" | "updated" | "unchanged" | "error"; code?: string; reason?: string; groups?: string[] }[] = [];
  const byKey = new Map<string, Parsed>(); // คน = อีเมล+ชื่อ ซ้ำในชุดเดียวกัน: แถวหลังชนะ (อีเมลเดียวชื่อต่างกัน = คนละคน)
  for (const raw of parsed.data.rows) {
    const r = row.safeParse(cleanRaw(raw));
    const i = (raw as { i?: number })?.i;
    if (!r.success) {
      const f = r.error.issues[0]?.path[0];
      const reason = f ? `ช่อง “${FIELD_TH[String(f)] ?? String(f)}” ไม่ถูกต้องหรือว่างอยู่` : "ข้อมูลไม่ครบหรืออีเมลไม่ถูกต้อง";
      errors.push({ i, reason }); items.push({ i, status: "error", reason }); continue;
    }
    byKey.set(personKey(r.data.email, r.data.name), r.data);
  }

  const sb = db();

  // กลุ่ม: ถ้าระบุกลุ่ม (ทั้งชุดหรือรายแถว) ตารางกลุ่มต้องพร้อมใช้
  const wantsGroup = !!(parsed.data.groupId || parsed.data.groupName || [...byKey.values()].some((r) => r.group));
  if (wantsGroup) {
    const t = await sb.from("user_groups").select("id").limit(1);
    if (t.error) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าตารางกลุ่ม (รันไฟล์ SQL 0005_groups.sql ใน Supabase ก่อน)" }, { status: 500 });
  }
  const groupCache = new Map<string, { id: string; label: string } | null>();
  const groupByLabel = async (label: string) => {
    const k = label.trim().toLowerCase();
    if (!groupCache.has(k)) { const g = await ensureGroup(label); groupCache.set(k, g ? { id: g.id, label: g.label } : null); }
    return groupCache.get(k) ?? null;
  };
  let defaultGroup: { id: string; label: string } | null = null;
  if (parsed.data.groupId) {
    const { data: g } = await sb.from("user_groups").select("id, label").eq("id", parsed.data.groupId).maybeSingle();
    if (!g) return NextResponse.json({ error: "ไม่พบกลุ่มที่เลือก" }, { status: 400 });
    defaultGroup = g as { id: string; label: string };
  } else if (parsed.data.groupName) defaultGroup = await groupByLabel(parsed.data.groupName);
  const idByKey = new Map<string, string>(); // คน (อีเมล+ชื่อ) → id ผู้เข้าร่วม (ไว้จัดเข้ากลุ่ม)
  const keys = [...new Set([...byKey.values()].map((r) => emailKey(r.email)))];
  const { data: existing, error: e1 } = keys.length
    ? await sb.from("participants").select("id, code, name, email_key, extra").in("email_key", keys)
    : { data: [], error: null };
  if (e1) return NextResponse.json({ error: "query failed" }, { status: 500 });
  const have = new Map((existing ?? []).map((p) => [`${p.email_key}|${nameKey(p.name as string)}`, p]));
  for (const [k, p] of have) idByKey.set(k, p.id as string);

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
      code, name: r.name, email: r.email.toLowerCase(), email_key: emailKey(r.email), phone: r.phone ? phoneOf(r.phone) : null,
      school: r.school || null, source: "form", extra: extraOf(r),
    };
  };
  if (fresh.length) {
    const rows = fresh.map(([k, r]) => mk(k, r));
    const { data: made, error } = await sb.from("participants").insert(rows).select("id, email_key, name");
    if (!error) {
      created = rows.length;
      for (const m of made ?? []) idByKey.set(`${m.email_key}|${nameKey(m.name as string)}`, m.id as string);
      fresh.forEach(([, r], idx) => items.push({ i: r.i, status: "created", code: rows[idx].code }));
    } else {
      // รหัสชนหรือมีข้อมูลซ้ำ: ลงทีละแถวและสุ่มรหัสใหม่เมื่อชน
      for (const [k, r] of fresh) {
        let ok = false;
        let usedCode = "";
        for (let t = 0; t < 4 && !ok; t++) {
          const row = mk(k, r);
          usedCode = row.code;
          const { data: one, error: e } = await sb.from("participants").insert(row).select("id").single();
          if (!e) { ok = true; if (one) idByKey.set(k, one.id as string); }
          else if (e.code !== "23505") break;
        }
        if (ok) { created++; items.push({ i: r.i, status: "created", code: usedCode }); }
        else { errors.push({ i: r.i, reason: "บันทึกไม่สำเร็จ (อาจมีอีเมลซ้ำ)" }); items.push({ i: r.i, status: "error", reason: "บันทึกไม่สำเร็จ (อาจมีอีเมลซ้ำ)" }); }
      }
    }
  }

  // จัดเข้ากลุ่ม: คนที่มีอยู่แล้วก็ได้เข้ากลุ่มด้วย (คนเดียวลงทะเบียนได้หลายกลุ่ม) ไม่แตะกลุ่มอื่นที่อยู่เดิม
  let grouped = 0;
  if (wantsGroup) {
    const member: { participant_id: string; group_id: string }[] = [];
    const labelsOf = new Map<number | undefined, string[]>();
    for (const [k, r] of byKey) {
      const pid = idByKey.get(k);
      if (!pid) continue;
      const gs: { id: string; label: string }[] = [];
      if (defaultGroup) gs.push(defaultGroup);
      if (r.group) { const g = await groupByLabel(r.group); if (g && !gs.some((x) => x.id === g.id)) gs.push(g); }
      for (const g of gs) member.push({ participant_id: pid, group_id: g.id });
      labelsOf.set(r.i, gs.map((g) => g.label));
    }
    if (member.length) {
      const { error } = await sb.from("participant_groups").upsert(member, { onConflict: "participant_id,group_id", ignoreDuplicates: true });
      if (error) errors.push({ reason: "จัดเข้ากลุ่มไม่สำเร็จ" });
      else grouped = member.length;
    }
    for (const it of items) if (it.status !== "error") it.groups = labelsOf.get(it.i) ?? [];
  }
  return NextResponse.json({ created, updated, unchanged, errors, items, grouped });
}
