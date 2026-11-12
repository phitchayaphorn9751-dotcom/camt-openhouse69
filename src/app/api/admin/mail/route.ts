import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { getMailTemplate } from "@/lib/mail-template";
import { defaultVariant, familyCid, familyTicketEmail, mailConfigured, mailSender, QR_CID, sendMail, siteUrl, ticketEmail, ticketQrPng } from "@/lib/mail";
import { slotDisplay } from "@/lib/slot";

export const maxDuration = 60;

type Sent = { sentAt: string; count: number };
type Extra = { slot?: string; slotKey?: string; mail?: Sent; mailG?: Record<string, Sent>; mailError?: { at: string; reason: string } } & Record<string, unknown>;
const BATCH = 8; // ส่งทีละชุดต่อคำขอ (ฟังก์ชันอยู่ได้ 60 วินาที: 8 ฉบับ ≈ 20–40 วินาที เผื่อเวลาไว้)
const GAP_MS = 1500; // เว้นช่วงระหว่างฉบับ ไม่ยิงรัว (ลดโอกาสถูกมองเป็นสแปม)
const gKey = (g: string) => g.replace(/-/g, ""); // คีย์สถานะการส่งต่อกลุ่มใน extra.mailG
const sentOf = (x: Extra, g?: string): Sent | undefined => (g ? x.mailG?.[gKey(g)] : x.mail);
// ขอบเขตผู้รับ: "none" = ผู้เข้าร่วม (ไม่อยู่กลุ่มใด) · uuid = สมาชิกกลุ่มนั้น · ไม่ระบุ = ทุกคน
const validGid = (g: string | null | undefined) => (g === "none" || (g && /^[0-9a-f-]{36}$/i.test(g)) ? (g as string) : undefined);
const realGroup = (g?: string) => (g && g !== "none" ? g : undefined); // กลุ่มจริง (ใช้กับข้อความ/สถานะการส่งต่อกลุ่ม)
const groupEmbed = (g?: string) => (g === "none" ? ", pg:participant_groups(group_id)" : g ? ", pgf:participant_groups!inner(group_id)" : "");
// ใส่เงื่อนไขขอบเขตผู้รับลงในคำค้น (ชนิดของ query builder ซ้อนลึก จึงรับเป็น any)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const scoped = (q: any, g?: string) => (g === "none" ? q.is("pg", null) : g ? q.eq("pgf.group_id", g) : q);
type Row = { id: string; code: string; name: string; email: string; email_key: string; source: string; extra: unknown };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** สถานะระบบอีเมล + จำนวนผู้รับ (ค่าเริ่มต้นไม่รวม Walk-in ใส่ ?walkin=1 เพื่อรวม) */
export async function GET(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // ?list=1 → รายชื่อผู้รับพร้อมสถานะการส่งรายคน (ส่งแล้ว/ยังไม่ส่ง/ล้มเหลว)
  const sp = new URL(req.url).searchParams;
  const withWalkin = sp.get("walkin") === "1";
  const group = validGid(sp.get("group"));
  if (sp.get("list") === "1") {
    const { data: all } = await fetchAll(() => {
      let lq = db().from("participants").select(`id, name, email, source, extra${groupEmbed(group)}` as "*").not("email", "is", null);
      lq = scoped(lq, group);
      if (!withWalkin) lq = lq.neq("source", "walkin");
      return lq.order("name", { ascending: true }).order("id");
    });
    const items = (all ?? []).map((p) => {
      const x = (p.extra ?? {}) as Extra;
      const sm = sentOf(x, realGroup(group));
      return { id: p.id as string, name: p.name as string, email: p.email as string, status: sm?.sentAt ? "sent" : x.mailError ? "failed" : "pending", sentAt: sm?.sentAt ?? null, count: sm?.count ?? 0, error: x.mailError?.reason ?? null };
    });
    return NextResponse.json({ items });
  }
  const { data } = await fetchAll(() => {
    const sq = db().from("participants").select(`email, source, extra${groupEmbed(group)}` as "*");
    return scoped(sq, group).order("id");
  });
  let withEmail = 0, sent = 0, pending = 0;
  for (const p of data ?? []) {
    if (!p.email || (p.source === "walkin" && !withWalkin)) continue;
    withEmail++;
    if (sentOf((p.extra ?? {}) as Extra, realGroup(group))?.sentAt) sent++; else pending++;
  }
  return NextResponse.json({ configured: mailConfigured(), sender: mailSender(), site: siteUrl(), includeLink: defaultVariant() === "full", withEmail, sent, pending });
}

const body = z.object({
  mode: z.enum(["pending", "all", "one", "test"]),
  id: z.string().optional(),
  to: z.string().trim().email().optional(),
  group: z.union([z.literal("none"), z.string().uuid()]).optional(), // "none" = ผู้เข้าร่วม (ไม่มีกลุ่ม) · uuid = สมาชิกกลุ่มนั้น (ใช้ข้อความและสถานะการส่งของกลุ่มนั้น)
  after: z.string().optional(), // ใช้ต่อชุด: id ล่าสุดที่ส่งแล้วในรอบนี้ (mode all)
  walkin: z.boolean().optional(), // รวมผู้ที่ลงทะเบียนหน้างาน (Walk-in) ในการส่งกลุ่ม
  variant: z.enum(["auto", "full", "nolink", "plain"]).optional(), // ใช้กับ mode test: เลือกรูปแบบอีเมล (auto = เหมือนที่ส่งจริง)
});

/** ส่งอีเมลแจ้งผู้สมัคร (แอดมิน) pending = เฉพาะที่ยังไม่เคยส่ง / all = ทุกคน (ต่อชุด) / one = รายคน / test = ส่งทดสอบถึงอีเมลที่ระบุ */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!mailConfigured()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าอีเมลผู้ส่ง (MAIL_USER / MAIL_PASSWORD)" }, { status: 503 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const { mode, id, to, after, walkin, group, variant: chosen = "auto" } = parsed.data;
  const variant = chosen === "auto" ? defaultVariant() : chosen;
  const tpl = await getMailTemplate(realGroup(group));

  if (mode === "test") {
    if (!to) return NextResponse.json({ error: "กรุณาระบุอีเมลที่จะส่งทดสอบ" }, { status: 400 });
    try {
      const mail = ticketEmail({ name: "ผู้ทดสอบระบบ", email: to, code: "NXT-TEST00", slot: "12 พ.ย. 2569 · 11:00 น." }, undefined, variant, tpl);
      await sendMail({
        to, ...mail,
        subject: chosen === "auto" ? mail.subject : `${mail.subject} [ทดสอบ: ${variant === "full" ? "มีลิงก์" : variant === "nolink" ? "ไม่มีลิงก์" : "ข้อความล้วน"}]`,
        attachments: variant === "plain" ? [] : [{ filename: "ticket-NXT-TEST00.png", content: await ticketQrPng("NXT-TEST00"), cid: QR_CID, contentType: "image/png", contentDisposition: "inline" }],
      });
      return NextResponse.json({ ok: true, sent: 1, failed: 0, done: true });
    } catch (e) {
      return NextResponse.json({ error: `ส่งไม่สำเร็จ: ${e instanceof Error ? e.message : "ไม่ทราบสาเหตุ"}` }, { status: 502 });
    }
  }

  const sb = db();
  let q = sb.from("participants").select(`id, code, name, email, email_key, source, extra${groupEmbed(group)}` as "*").not("email", "is", null).order("id", { ascending: true });
  q = scoped(q, group);
  if (mode === "one") {
    if (!id) return NextResponse.json({ error: "ไม่พบผู้รับ" }, { status: 400 });
    q = q.eq("id", id);
  } else {
    if (!walkin) q = q.neq("source", "walkin");
    if (mode === "pending") q = realGroup(group) ? q.is(`extra->mailG->>${gKey(realGroup(group)!)}`, null) : q.is("extra->mail", null);
    if (after) q = q.gt("id", after);
  }
  const { data, error } = await q.limit(mode === "one" ? 1 : BATCH);
  if (error) return NextResponse.json({ error: "อ่านรายชื่อไม่สำเร็จ" }, { status: 500 });

  let sent = 0;
  const failed: { name: string; reason: string }[] = [];
  let last = after ?? "";
  let first = true;
  const sb2 = sb;
  /** คนที่ใช้อีเมลเดียวกัน (ตามเงื่อนไขเดียวกับรอบนี้) เรียงตาม id: คนแรกเป็น "หัวหน้า" ที่ส่งแทนทุกคน */
  async function familyOf(p: Row): Promise<Row[]> {
    if (mode === "one") return [p];
    let fq = sb2.from("participants").select(`id, code, name, email, email_key, source, extra${groupEmbed(group)}` as "*").eq("email_key", p.email_key).order("id", { ascending: true });
    fq = scoped(fq, group);
    if (!walkin) fq = fq.neq("source", "walkin");
    if (mode === "pending") fq = realGroup(group) ? fq.is(`extra->mailG->>${gKey(realGroup(group)!)}`, null) : fq.is("extra->mail", null);
    const { data: fam } = await fq.limit(20);
    const rows = (fam ?? []) as unknown as Row[];
    return rows.length ? rows : [p];
  }
  for (const p0 of (data ?? []) as unknown as Row[]) {
    last = p0.id;
    const fam = await familyOf(p0);
    if (fam[0].id !== p0.id) continue; // คนในครอบครัวเดียวกัน ส่งไปพร้อมหัวหน้าแล้ว
    if (!first && mode !== "one") await sleep(GAP_MS);
    first = false;
    const slotOf = (r: Row) => { const x = (r.extra ?? {}) as Extra; return x.slot ? slotDisplay(x.slot, x.slotKey) : null; };
    try {
      if (fam.length === 1) {
        await sendMail({
          to: p0.email,
          ...ticketEmail({ name: p0.name, email: p0.email, code: p0.code, slot: slotOf(p0) }, undefined, undefined, tpl),
          attachments: [{ filename: `ticket-${p0.code}.png`, content: await ticketQrPng(p0.code), cid: QR_CID, contentType: "image/png", contentDisposition: "inline" }],
        });
      } else {
        const mail = familyTicketEmail(fam.map((r) => ({ name: r.name, code: r.code, slot: slotOf(r) })), p0.email, undefined, tpl);
        await sendMail({
          to: p0.email, ...mail,
          attachments: await Promise.all(fam.map(async (r, i) => ({ filename: `ticket-${r.code}.png`, content: await ticketQrPng(r.code), cid: familyCid(i), contentType: "image/png", contentDisposition: "inline" as const }))),
        });
      }
      for (const r of fam) {
        const extra = (r.extra ?? {}) as Extra;
        const rg = realGroup(group);
        const stamp = { sentAt: new Date().toISOString(), count: (sentOf(extra, rg)?.count ?? 0) + 1 };
        const next = (rg ? { ...extra, mail: { sentAt: stamp.sentAt, count: (extra.mail?.count ?? 0) + 1 }, mailG: { ...(extra.mailG ?? {}), [gKey(rg)]: stamp } } : { ...extra, mail: stamp }) as Extra;
        delete next.mailError;
        await sb.from("participants").update({ extra: next }).eq("id", r.id);
      }
      sent += fam.length;
    } catch (e) {
      const reason = e instanceof Error ? e.message.slice(0, 120) : "ส่งไม่สำเร็จ";
      failed.push({ name: fam.map((r) => r.name).join(", "), reason });
      // จดสาเหตุไว้ให้ดูในรายการ (ยังนับเป็นยังไม่ส่ง จึงส่งซ้ำได้)
      for (const r of fam) await sb.from("participants").update({ extra: { ...((r.extra ?? {}) as Extra), mailError: { at: new Date().toISOString(), reason } } }).eq("id", r.id);
    }
  }
  const done = mode === "one" || (data ?? []).length < BATCH;
  return NextResponse.json({ ok: true, sent, failed: failed.reduce((a, f) => a + Math.max(1, f.name.split(", ").length), 0), failures: failed.slice(0, 5), done, last });
}
