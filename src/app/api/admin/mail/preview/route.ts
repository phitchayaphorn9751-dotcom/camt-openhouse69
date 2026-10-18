import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { ticketEmail, ticketQrDataUrl } from "@/lib/mail";
import { slotDisplay } from "@/lib/slot";

/** ตัวอย่างอีเมลที่จะส่ง (ใช้ข้อมูลผู้สมัครคนแรกที่มีอีเมล ถ้าไม่มีใช้ข้อมูลสมมติ) ไม่ส่งจริง */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data } = await db().from("participants").select("code, name, email, extra").not("email", "is", null).neq("source", "walkin").order("created_at", { ascending: true }).limit(1);
  const p = data?.[0];
  const extra = (p?.extra ?? {}) as { slot?: string; slotKey?: string };
  const sample = p
    ? { name: p.name as string, email: p.email as string, code: p.code as string, slot: extra.slot ? slotDisplay(extra.slot, extra.slotKey) : null }
    : { name: "สมชาย ใจดี", email: "somchai@gmail.com", code: "NXT-ABC234", slot: "12 พ.ย. 2569 · 11:00 น." };
  const mail = ticketEmail(sample, await ticketQrDataUrl(sample.code));
  return NextResponse.json({ subject: mail.subject, html: mail.html, to: sample.email, forName: sample.name, real: !!p });
}
