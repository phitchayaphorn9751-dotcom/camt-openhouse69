import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { defaultVariant, familyCid, familyTicketEmail, mergeTemplate, ticketEmail, ticketQrDataUrl } from "@/lib/mail";
import { getMailTemplate } from "@/lib/mail-template";
import { slotDisplay } from "@/lib/slot";

/** ตัวอย่างอีเมลที่จะส่ง (ใช้ข้อมูลผู้สมัครคนแรกที่มีอีเมล ถ้าไม่มีใช้ข้อมูลสมมติ) ไม่ส่งจริง POST = ดูตัวอย่างจากข้อความที่กำลังแก้ (ยังไม่บันทึก) */
async function build(draft?: unknown, scope?: string, family = false) {
  // scope: "none" = ผู้เข้าร่วม (ไม่มีกลุ่ม) · uuid = กลุ่ม · ไม่ระบุ = ทุกคน · ข้อความเฉพาะกลุ่มใช้เมื่อเป็น uuid
  const group = scope && scope !== "none" ? scope : undefined;
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (family) {
    // ตัวอย่างอีเมลรวมหลายคน: ใช้ข้อมูลสมมติ 3 คน (ภาพ QR ฝังในตัวอย่าง)
    const tplF = draft ? mergeTemplate(draft) : await getMailTemplate(group);
    const ppl = [
      { name: "สมชาย ใจดี", code: "NXT-AB2C3D", slot: "12 พ.ย. 2569 · 11:00 น." },
      { name: "สมหญิง ใจดี", code: "NXT-EF4G5H", slot: "12 พ.ย. 2569 · 11:00 น." },
      { name: "สมศักดิ์ ใจดี", code: "NXT-JK6M7N", slot: "13 พ.ย. 2569 · 09:00 น." },
    ];
    const m = familyTicketEmail(ppl, "parent@gmail.com", defaultVariant(), tplF);
    let html = m.html;
    for (let i = 0; i < ppl.length; i++) html = html.replace(`cid:${familyCid(i)}`, await ticketQrDataUrl(ppl[i].code));
    return NextResponse.json({ subject: m.subject, html, to: "parent@gmail.com", forName: "ตัวอย่าง 3 คน", real: false });
  }
  // ตัวอย่างใช้คนแรกในขอบเขตที่เลือก (กลุ่ม/ผู้เข้าร่วม) ถ้าขอบเขตนั้นไม่มีคนจะใช้ข้อมูลสมมติ
  let sq = db().from("participants").select(`code, name, email, extra${scope === "none" ? ", pg:participant_groups(group_id)" : group ? ", pgf:participant_groups!inner(group_id)" : ""}` as "*").not("email", "is", null).neq("source", "walkin").order("created_at", { ascending: true });
  if (scope === "none") sq = sq.is("pg", null);
  else if (group) sq = sq.eq("pgf.group_id", group);
  const { data } = await sq.limit(1);
  const p = (data as unknown as { code: string; name: string; email: string; extra: unknown }[] | null)?.[0];
  const extra = (p?.extra ?? {}) as { slot?: string; slotKey?: string };
  const sample = p
    ? { name: p.name as string, email: p.email as string, code: p.code as string, slot: extra.slot ? slotDisplay(extra.slot, extra.slotKey) : null }
    : { name: "สมชาย ใจดี", email: "somchai@gmail.com", code: "NXT-ABC234", slot: "12 พ.ย. 2569 · 11:00 น." };
  const tpl = draft ? mergeTemplate(draft) : await getMailTemplate(group);
  const mail = ticketEmail(sample, await ticketQrDataUrl(sample.code), undefined, tpl);
  return NextResponse.json({ subject: mail.subject, html: mail.html, to: sample.email, forName: sample.name, real: !!p });
}

const gid = (req: Request) => { const g = new URL(req.url).searchParams.get("group"); return g === "none" || (g && /^[0-9a-f-]{36}$/i.test(g)) ? (g as string) : undefined; };
const isFamily = (req: Request) => new URL(req.url).searchParams.get("family") === "1";
export const GET = (req: Request) => build(undefined, gid(req), isFamily(req));
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return build(body?.template, gid(req), isFamily(req));
}
