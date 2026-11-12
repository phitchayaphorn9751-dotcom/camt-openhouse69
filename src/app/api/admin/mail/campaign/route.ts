import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { urlQrDataUrl, urlQrPng, mailConfigured, sendMail } from "@/lib/mail";
import { CAMPAIGN_CID, campaignEmail, createCampaign, deleteCampaign, getCampaign, hasQr, listCampaigns, mergeCampaign, qrImageAttachment, saveCampaign, type Campaign } from "@/lib/mail-campaign";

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
const markOf = (x: Record<string, unknown> | null, id: string): Mark | undefined => (x?.mailC as Record<string, Mark> | undefined)?.[id];

/** HTML ตัวอย่าง (QR ฝังในภาพ) */
async function previewOf(c: Campaign) {
  const src = c.qrImage || (c.linkUrl ? await urlQrDataUrl(c.linkUrl) : null);
  const m = await campaignEmail(c, src);
  return { html: m.html, subject: m.subject };
}

/** ตั้งค่า + จำนวนผู้รับ (ทุกคน / ผู้เข้าร่วม ไม่มีกลุ่ม / กลุ่ม) · ?preview=1 HTML ตัวอย่าง · ?list=1 รายชื่อผู้รับพร้อมสถานะ */
export async function GET(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const sp = new URL(req.url).searchParams;
  if (sp.get("templates") === "1") return NextResponse.json({ templates: (await listCampaigns()).map((c) => ({ id: c.id, name: c.name, subject: c.subject, hasLink: !!c.linkUrl })) });
  const config = await getCampaign(sp.get("tid") ?? undefined);
  if (!config) return NextResponse.json({ error: "ไม่พบเทมเพลต" }, { status: 404 });
  if (sp.get("preview") === "1") return NextResponse.json(await previewOf(config));
  const group = validGid(sp.get("group"));
  const walkin = sp.get("walkin") === "1";
  const { data } = await fetchAll(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let q: any = db().from("participants").select(`id, name, email, source, extra${groupEmbed(group)}` as "*").not("email", "is", null);
    q = scoped(q, group);
    return q.order("name", { ascending: true }).order("id");
  });
  const rows = ((data ?? []) as Row[]).filter((p) => walkin || p.source !== "walkin");
  if (sp.get("list") === "1") {
    return NextResponse.json({ items: rows.map((p) => { const m = markOf(p.extra, config.id); return { id: p.id, name: p.name, email: p.email, status: m?.sentAt ? "sent" : "pending", sentAt: m?.sentAt ?? null }; }) });
  }
  const sent = rows.filter((p) => markOf(p.extra, config.id)?.sentAt).length;
  return NextResponse.json({ config, configured: mailConfigured(), total: rows.length, sent, pending: rows.length - sent });
}

/** POST {config} = ตัวอย่างจากข้อความที่กำลังแก้ (ยังไม่บันทึก) · POST {action:"new"} หรือใช้ PUT */
const sendBody = z.object({
  mode: z.enum(["pending", "test"]), to: z.string().trim().email().optional(), after: z.string().optional(), walkin: z.boolean().optional(),
  group: z.union([z.literal("none"), z.string().uuid()]).optional(),
});

/** บันทึกเทมเพลต (แก้ข้อความ/ลิงก์/รูป QR/ชื่อ) — id ต้องเป็นของเทมเพลตที่มีอยู่ */
export async function PUT(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const body = await req.json().catch(() => null);
  const id = typeof body?.config?.id === "string" ? body.config.id : "";
  const prev = await getCampaign(id);
  if (!prev) return NextResponse.json({ error: "ไม่พบเทมเพลต" }, { status: 404 });
  const config = mergeCampaign({ ...body.config, id: prev.id });
  await saveCampaign(config);
  return NextResponse.json({ config });
}

/** ลบเทมเพลต (?id=) — ประวัติการส่งในข้อมูลผู้สมัครยังอยู่ */
export async function DELETE(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[a-z0-9_-]{1,30}$/.test(id)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await deleteCampaign(id);
  return NextResponse.json({ ok: true });
}

/** ส่งประกาศ: pending = เฉพาะที่ยังไม่ได้รับประกาศนี้ (ต่อชุด) / test = ส่งทดสอบ / preview = ตัวอย่างจากร่าง · อีเมลเดียวที่มีหลายคนส่งฉบับเดียว */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const raw = await req.json().catch(() => null);
  if (raw?.action === "create") return NextResponse.json({ config: await createCampaign() });
  if (raw?.action === "duplicate") {
    const base = await getCampaign(typeof raw.id === "string" ? raw.id : undefined);
    return base ? NextResponse.json({ config: await createCampaign(base) }) : NextResponse.json({ error: "ไม่พบเทมเพลต" }, { status: 404 });
  }
  if (raw?.mode === "preview") {
    const cur = await getCampaign(typeof raw.tid === "string" ? raw.tid : undefined);
    return NextResponse.json(await previewOf(mergeCampaign({ ...raw.config, id: cur?.id })));
  }
  if (!mailConfigured()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าอีเมลผู้ส่ง (MAIL_USER / MAIL_PASSWORD)" }, { status: 503 });
  const b = sendBody.safeParse(raw);
  if (!b.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const config = await getCampaign(typeof raw?.tid === "string" ? raw.tid : undefined);
  if (!config) return NextResponse.json({ error: "ไม่พบเทมเพลต" }, { status: 404 });
  const { mode, to, after, walkin, group } = b.data;
  const custom = qrImageAttachment(config);
  const attach = !hasQr(config) ? [] : [custom ?? { filename: "qr-announce.png", content: await urlQrPng(config.linkUrl), cid: CAMPAIGN_CID, contentType: "image/png", contentDisposition: "inline" as const }];

  if (mode === "test") {
    if (!to) return NextResponse.json({ error: "กรุณาระบุอีเมลที่จะส่งทดสอบ" }, { status: 400 });
    try {
      const m = await campaignEmail(config);
      await sendMail({ to, ...m, attachments: attach });
      return NextResponse.json({ ok: true, sent: 1, failed: 0, done: true });
    } catch (e) { return NextResponse.json({ error: `ส่งไม่สำเร็จ: ${e instanceof Error ? e.message : "ไม่ทราบสาเหตุ"}` }, { status: 502 }); }
  }

  const sb = db();
  const col = `extra->mailC->>${config.id}`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any = sb.from("participants").select(`id, name, email, email_key, source, extra${groupEmbed(group)}` as "*").not("email", "is", null).is(col, null).order("id", { ascending: true });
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
    let fq: any = sb.from("participants").select(`id, name, email, email_key, source, extra${groupEmbed(group)}` as "*").eq("email_key", p0.email_key).is(col, null).order("id", { ascending: true });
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
        const mailC = { ...((x.mailC as Record<string, Mark>) ?? {}), [config.id]: { sentAt: new Date().toISOString(), count: (markOf(x, config.id)?.count ?? 0) + 1 } };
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
