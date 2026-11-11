import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { urlQrDataUrl, urlQrPng, mailConfigured, sendMail } from "@/lib/mail";
import { CAMPAIGN_CID, CAMPAIGN_KEY, campaignEmail, getCampaign, mergeCampaign, qrImageAttachment } from "@/lib/mail-campaign";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const BATCH = 8; // ส่งทีละชุดต่อคำขอ (ฟังก์ชันอยู่ได้ 60 วินาที)
const GAP_MS = 1500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
const validGid = (g: string | null | undefined) => (g === "none" || (g && /^[0-9a-f-]{36}$/i.test(g)) ? (g as string) : undefined);
const groupEmbed = (g?: string) => (g === "none" ? ", pg:participant_groups(group_id)" : g ? ", pgf:participant_groups!inner(group_id)" : "");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const scoped = (q: any, g?: string) => (g === "none" ? q.is("pg", null) : g ? q.eq("pgf.group_id", g) : q);
type Row = { id: string; name: string; email: string; email_key: string; source: string; extra: Record<string, unknown> | null };
type Mark = { sentAt: string; count: number };
const markOf = (x: Record<string, unknown> | null): Mark | undefined => (x?.mailC as Record<string, Mark> | undefined)?.[CAMPAIGN_KEY];

/** ตั้งค่า + จำนวนผู้รับ (ทุกคน / ผู้เข้าร่วม ไม่มีกลุ่ม / กลุ่ม) · ?preview=1 ส่ง HTML ตัวอย่าง */
export async function GET(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const sp = new URL(req.url).searchParams;
  const config = await getCampaign();
  if (sp.get("preview") === "1") {
    if (!config.linkUrl) return NextResponse.json({ html: "", subject: config.subject });
    const m = await campaignEmail(config, config.qrImage || (await urlQrDataUrl(config.linkUrl)));
    return NextResponse.json({ html: m.html, subject: m.subject });
  }
  const group = validGid(sp.get("group"));
  const walkin = sp.get("walkin") === "1";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = db().from("participants").select(`email, source, extra${groupEmbed(group)}` as "*").not("email", "is", null);
  q = scoped(q, group);
  const { data } = await q.limit(20000);
  let total = 0, sent = 0;
  for (const p of (data ?? []) as Row[]) { if (p.source === "walkin" && !walkin) continue; total++; if (markOf(p.extra)?.sentAt) sent++; }
  return NextResponse.json({ config, configured: mailConfigured(), total, sent, pending: total - sent });
}

/** บันทึกข้อความ/ลิงก์ของประกาศ */
export async function PUT(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const body = await req.json().catch(() => null);
  const config = mergeCampaign(body?.config);
  const { error } = await db().from("settings").upsert({ key: `mail_campaign:${CAMPAIGN_KEY}`, value: config });
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ config });
}

const sendBody = z.object({
  mode: z.enum(["pending", "test"]), to: z.string().trim().email().optional(), after: z.string().optional(), walkin: z.boolean().optional(),
  group: z.union([z.literal("none"), z.string().uuid()]).optional(),
});

/** ส่งประกาศ: pending = เฉพาะที่ยังไม่ได้รับประกาศนี้ (ต่อชุด) / test = ส่งทดสอบ · อีเมลเดียวกันที่มีหลายคนส่งฉบับเดียว */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  if (!mailConfigured()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าอีเมลผู้ส่ง (MAIL_USER / MAIL_PASSWORD)" }, { status: 503 });
  const b = sendBody.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const config = await getCampaign();
  if (!config.linkUrl) return NextResponse.json({ error: "ยังไม่ได้ใส่ลิงก์ (ต้องขึ้นต้นด้วย https://)" }, { status: 400 });
  const { mode, to, after, walkin, group } = b.data;
  const custom = qrImageAttachment(config);
  const attach = [custom ?? { filename: "qr-openchat.png", content: await urlQrPng(config.linkUrl), cid: CAMPAIGN_CID, contentType: "image/png", contentDisposition: "inline" as const }];

  if (mode === "test") {
    if (!to) return NextResponse.json({ error: "กรุณาระบุอีเมลที่จะส่งทดสอบ" }, { status: 400 });
    try {
      const m = await campaignEmail(config);
      await sendMail({ to, ...m, attachments: attach });
      return NextResponse.json({ ok: true, sent: 1, failed: 0, done: true });
    } catch (e) { return NextResponse.json({ error: `ส่งไม่สำเร็จ: ${e instanceof Error ? e.message : "ไม่ทราบสาเหตุ"}` }, { status: 502 }); }
  }

  const sb = db();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = sb.from("participants").select(`id, name, email, email_key, source, extra${groupEmbed(group)}` as "*").not("email", "is", null).is(`extra->mailC->>${CAMPAIGN_KEY}`, null).order("id", { ascending: true });
  q = scoped(q, group);
  if (!walkin) q = q.neq("source", "walkin");
  if (after) q = q.gt("id", after);
  const { data, error } = await q.limit(BATCH);
  if (error) return NextResponse.json({ error: "อ่านรายชื่อไม่สำเร็จ" }, { status: 500 });

  const m = await campaignEmail(config);
  let sent = 0, last = after ?? "";
  const failures: { name: string; reason: string }[] = [];
  let first = true;
  for (const p0 of (data ?? []) as Row[]) {
    last = p0.id;
    // คนที่ใช้อีเมลเดียวกัน (ตามเงื่อนไขเดียวกัน ที่ยังไม่ได้รับ) ส่งฉบับเดียว คนแรกเป็นหัวหน้า
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let fq: any = sb.from("participants").select(`id, name, email, email_key, source, extra${groupEmbed(group)}` as "*").eq("email_key", p0.email_key).is(`extra->mailC->>${CAMPAIGN_KEY}`, null).order("id", { ascending: true });
    fq = scoped(fq, group);
    if (!walkin) fq = fq.neq("source", "walkin");
    const { data: fam } = await fq.limit(20);
    const people = ((fam ?? []) as Row[]).length ? (fam as Row[]) : [p0];
    if (people[0].id !== p0.id) continue;
    if (!first) await sleep(GAP_MS);
    first = false;
    try {
      await sendMail({ to: p0.email, ...m, attachments: attach });
      for (const r of people) {
        const x = (r.extra ?? {}) as Record<string, unknown>;
        const prev = markOf(x);
        const mailC = { ...((x.mailC as Record<string, Mark>) ?? {}), [CAMPAIGN_KEY]: { sentAt: new Date().toISOString(), count: (prev?.count ?? 0) + 1 } };
        await sb.from("participants").update({ extra: { ...x, mailC } }).eq("id", r.id);
      }
      sent += people.length;
    } catch (e) {
      failures.push({ name: people.map((r) => r.name).join(", "), reason: e instanceof Error ? e.message.slice(0, 120) : "ส่งไม่สำเร็จ" });
    }
  }
  const failed = failures.reduce((n, f) => n + Math.max(1, f.name.split(", ").length), 0);
  return NextResponse.json({ ok: true, sent, failed, failures: failures.slice(0, 5), done: (data ?? []).length < BATCH, last });
}
