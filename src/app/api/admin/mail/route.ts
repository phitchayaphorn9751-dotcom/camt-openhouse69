import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { getMailTemplate } from "@/lib/mail-template";
import { defaultVariant, mailConfigured, mailSender, QR_CID, sendMail, siteUrl, ticketEmail, ticketQrPng } from "@/lib/mail";
import { slotDisplay } from "@/lib/slot";

export const maxDuration = 60;

type Extra = { slot?: string; slotKey?: string; mail?: { sentAt: string; count: number }; mailError?: { at: string; reason: string } } & Record<string, unknown>;
const BATCH = 12; // ส่งทีละชุดต่อคำขอ (ไม่เกินเวลาของฟังก์ชัน)
const GAP_MS = 1500; // เว้นช่วงระหว่างฉบับ ไม่ยิงรัว (ลดโอกาสถูกมองเป็นสแปม)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** สถานะระบบอีเมล + จำนวนผู้รับ (ค่าเริ่มต้นไม่รวม Walk-in ใส่ ?walkin=1 เพื่อรวม) */
export async function GET(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // ?list=1 → รายชื่อผู้รับพร้อมสถานะการส่งรายคน (ส่งแล้ว/ยังไม่ส่ง/ล้มเหลว)
  const sp = new URL(req.url).searchParams;
  const withWalkin = sp.get("walkin") === "1";
  if (sp.get("list") === "1") {
    let lq = db().from("participants").select("id, name, email, source, extra").not("email", "is", null);
    if (!withWalkin) lq = lq.neq("source", "walkin");
    const { data: all } = await lq.order("name", { ascending: true }).limit(20000);
    const items = (all ?? []).map((p) => {
      const x = (p.extra ?? {}) as Extra;
      return { id: p.id as string, name: p.name as string, email: p.email as string, status: x.mail?.sentAt ? "sent" : x.mailError ? "failed" : "pending", sentAt: x.mail?.sentAt ?? null, count: x.mail?.count ?? 0, error: x.mailError?.reason ?? null };
    });
    return NextResponse.json({ items });
  }
  const { data } = await db().from("participants").select("email, source, extra").limit(20000);
  let withEmail = 0, sent = 0, pending = 0;
  for (const p of data ?? []) {
    if (!p.email || (p.source === "walkin" && !withWalkin)) continue;
    withEmail++;
    if ((p.extra as Extra | null)?.mail?.sentAt) sent++; else pending++;
  }
  return NextResponse.json({ configured: mailConfigured(), sender: mailSender(), site: siteUrl(), includeLink: defaultVariant() === "full", withEmail, sent, pending });
}

const body = z.object({
  mode: z.enum(["pending", "all", "one", "test"]),
  id: z.string().optional(),
  to: z.string().trim().email().optional(),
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
  const { mode, id, to, after, walkin, variant: chosen = "auto" } = parsed.data;
  const variant = chosen === "auto" ? defaultVariant() : chosen;
  const tpl = await getMailTemplate();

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
  let q = sb.from("participants").select("id, code, name, email, source, extra").not("email", "is", null).order("id", { ascending: true });
  if (mode === "one") {
    if (!id) return NextResponse.json({ error: "ไม่พบผู้รับ" }, { status: 400 });
    q = q.eq("id", id);
  } else {
    if (!walkin) q = q.neq("source", "walkin");
    if (mode === "pending") q = q.is("extra->mail", null);
    if (after) q = q.gt("id", after);
  }
  const { data, error } = await q.limit(mode === "one" ? 1 : BATCH);
  if (error) return NextResponse.json({ error: "อ่านรายชื่อไม่สำเร็จ" }, { status: 500 });

  let sent = 0;
  const failed: { name: string; reason: string }[] = [];
  let last = after ?? "";
  let first = true;
  for (const p of data ?? []) {
    last = p.id;
    if (!first && mode !== "one") await sleep(GAP_MS);
    first = false;
    const extra = (p.extra ?? {}) as Extra;
    try {
      await sendMail({
        to: p.email!,
        ...ticketEmail({ name: p.name, email: p.email!, code: p.code, slot: extra.slot ? slotDisplay(extra.slot, extra.slotKey) : null }, undefined, undefined, tpl),
        attachments: [{ filename: `ticket-${p.code}.png`, content: await ticketQrPng(p.code), cid: QR_CID, contentType: "image/png", contentDisposition: "inline" }],
      });
      const next = { ...extra, mail: { sentAt: new Date().toISOString(), count: (extra.mail?.count ?? 0) + 1 } } as Extra;
      delete next.mailError;
      await sb.from("participants").update({ extra: next }).eq("id", p.id);
      sent++;
    } catch (e) {
      const reason = e instanceof Error ? e.message.slice(0, 120) : "ส่งไม่สำเร็จ";
      failed.push({ name: p.name, reason });
      // จดสาเหตุไว้ให้ดูในรายการ (ยังนับเป็นยังไม่ส่ง จึงส่งซ้ำได้)
      await sb.from("participants").update({ extra: { ...extra, mailError: { at: new Date().toISOString(), reason } } }).eq("id", p.id);
    }
  }
  const done = mode === "one" || (data ?? []).length < BATCH;
  return NextResponse.json({ ok: true, sent, failed: failed.length, failures: failed.slice(0, 5), done, last });
}
