import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailConfigured, mailSender, QR_CID, sendMail, siteUrl, ticketEmail, ticketQrPng } from "@/lib/mail";
import { slotDisplay } from "@/lib/slot";

export const maxDuration = 60;

type Extra = { slot?: string; slotKey?: string; mail?: { sentAt: string; count: number } } & Record<string, unknown>;
const BATCH = 12; // ส่งทีละชุดต่อคำขอ (ไม่เกินเวลาของฟังก์ชัน)

/** สถานะระบบอีเมล + จำนวนผู้รับ (ไม่ส่งให้ Walk-in เพราะลงทะเบียนหน้างานเอง) */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data } = await db().from("participants").select("email, source, extra").limit(20000);
  let withEmail = 0, sent = 0, pending = 0;
  for (const p of data ?? []) {
    if (!p.email || p.source === "walkin") continue;
    withEmail++;
    if ((p.extra as Extra | null)?.mail?.sentAt) sent++; else pending++;
  }
  return NextResponse.json({ configured: mailConfigured(), sender: mailSender(), site: siteUrl(), withEmail, sent, pending });
}

const body = z.object({
  mode: z.enum(["pending", "all", "one", "test"]),
  id: z.string().optional(),
  to: z.string().trim().email().optional(),
  after: z.string().optional(), // ใช้ต่อชุด: id ล่าสุดที่ส่งแล้วในรอบนี้ (mode all)
});

/** ส่งอีเมลแจ้งผู้สมัคร (แอดมิน) pending = เฉพาะที่ยังไม่เคยส่ง / all = ทุกคน (ต่อชุด) / one = รายคน / test = ส่งทดสอบถึงอีเมลที่ระบุ */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!mailConfigured()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าอีเมลผู้ส่ง (MAIL_USER / MAIL_PASSWORD)" }, { status: 503 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const { mode, id, to, after } = parsed.data;

  if (mode === "test") {
    if (!to) return NextResponse.json({ error: "กรุณาระบุอีเมลที่จะส่งทดสอบ" }, { status: 400 });
    try {
      await sendMail({
        to, ...ticketEmail({ name: "ผู้ทดสอบระบบ", email: to, code: "NXT-TEST00", slot: "12 พ.ย. 2569 · 11:00 น." }),
        attachments: [{ filename: "ticket-NXT-TEST00.png", content: await ticketQrPng("NXT-TEST00"), cid: QR_CID, contentType: "image/png" }],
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
    q = q.neq("source", "walkin");
    if (mode === "pending") q = q.is("extra->mail", null);
    if (after) q = q.gt("id", after);
  }
  const { data, error } = await q.limit(mode === "one" ? 1 : BATCH);
  if (error) return NextResponse.json({ error: "อ่านรายชื่อไม่สำเร็จ" }, { status: 500 });

  let sent = 0;
  const failed: { name: string; reason: string }[] = [];
  let last = after ?? "";
  for (const p of data ?? []) {
    last = p.id;
    const extra = (p.extra ?? {}) as Extra;
    try {
      await sendMail({
        to: p.email!,
        ...ticketEmail({ name: p.name, email: p.email!, code: p.code, slot: extra.slot ? slotDisplay(extra.slot, extra.slotKey) : null }),
        attachments: [{ filename: `ticket-${p.code}.png`, content: await ticketQrPng(p.code), cid: QR_CID, contentType: "image/png" }],
      });
      await sb.from("participants").update({ extra: { ...extra, mail: { sentAt: new Date().toISOString(), count: (extra.mail?.count ?? 0) + 1 } } }).eq("id", p.id);
      sent++;
    } catch (e) {
      failed.push({ name: p.name, reason: e instanceof Error ? e.message.slice(0, 120) : "ส่งไม่สำเร็จ" });
    }
  }
  const done = mode === "one" || (data ?? []).length < BATCH;
  return NextResponse.json({ ok: true, sent, failed: failed.length, failures: failed.slice(0, 5), done, last });
}
