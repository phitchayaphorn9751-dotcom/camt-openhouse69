import nodemailer from "nodemailer";
import QRCode from "qrcode";
import { qrPayload } from "@/lib/code";

/**
 * ส่งอีเมลผ่าน SMTP (ค่าเริ่มต้น Gmail + App Password) ตั้งค่าด้วย env:
 *   MAIL_USER        อีเมลผู้ส่ง เช่น camt.nextopia@gmail.com
 *   MAIL_PASSWORD    App Password 16 หลักของบัญชีนั้น (ไม่ใช่รหัสผ่านปกติ)
 *   MAIL_FROM_NAME   ชื่อผู้ส่งที่ผู้รับเห็น (ไม่บังคับ)
 *   MAIL_HOST/PORT   ถ้าไม่ใช้ Gmail (ไม่บังคับ)
 *   SITE_URL         ลิงก์เว็บที่ใส่ในอีเมล (ไม่บังคับ ค่าเริ่มต้นเป็นโดเมนบน Vercel)
 *   MAIL_DRY_RUN=1   ทดลองโดยไม่ส่งจริง
 */
/** อีเมลจริงใส่ลิงก์เว็บหรือไม่ (ค่าเริ่มต้นไม่ใส่ เพราะทดสอบแล้วลิงก์ vercel.app ทำให้ตกสแปม) ถ้ามีโดเมนของคณะแล้วตั้ง MAIL_INCLUDE_LINK=1 */
export const defaultVariant = (): MailVariant => (process.env.MAIL_INCLUDE_LINK === "1" ? "full" : "nolink");
export const mailConfigured = () => !!process.env.MAIL_USER && (!!process.env.MAIL_PASSWORD || process.env.MAIL_DRY_RUN === "1");
export const mailSender = () => process.env.MAIL_USER ?? "";
export const siteUrl = () => (process.env.SITE_URL || "https://camt-nextopia.vercel.app").replace(/\/$/, "");

function transport() {
  if (process.env.MAIL_DRY_RUN === "1") return nodemailer.createTransport({ jsonTransport: true });
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.MAIL_PORT || 465),
    secure: Number(process.env.MAIL_PORT || 465) === 465,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
  });
}

/** ภาพ QR ตั๋ว (PNG) ของรหัสนั้น ใช้แนบอีเมลและแสดงในตัวอีเมล */
export const ticketQrPng = (code: string) => QRCode.toBuffer(qrPayload(code), { width: 560, margin: 2, errorCorrectionLevel: "M", type: "png" });
export const ticketQrDataUrl = (code: string) => QRCode.toDataURL(qrPayload(code), { width: 560, margin: 2, errorCorrectionLevel: "M" });
export const QR_CID = "ticket-qr@nextopia";

/** รูปแบบอีเมลสำหรับทดสอบหาสาเหตุสแปม: full = ครบ / nolink = ไม่มีลิงก์เว็บ / plain = ข้อความล้วน (ไม่มี HTML ไม่มีภาพ ไม่มีลิงก์) */
export type MailVariant = "full" | "nolink" | "plain";

export type MailAttachment = { filename: string; content: Buffer; cid?: string; contentType?: string; contentDisposition?: "inline" | "attachment" };

export async function sendMail(opts: { to: string; subject: string; html: string; text: string; attachments?: MailAttachment[] }) {
  const name = process.env.MAIL_FROM_NAME || "CAMT Nextopia";
  const { html, ...rest } = opts;
  return transport().sendMail({ from: `"${name}" <${mailSender()}>`, replyTo: mailSender(), ...rest, ...(html ? { html } : {}) });
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** อีเมลแจ้งผู้สมัคร: ตั๋วเข้างานพร้อมแล้ว ให้ล็อกอิน Google ด้วยอีเมลนี้เพื่อรับ QR */
export function ticketEmail(p: { name: string; email: string; code: string; slot?: string | null }, qrSrc: string = `cid:${QR_CID}`, variant: MailVariant = defaultVariant()) {
  const url = siteUrl();
  const subject = "ตั๋วเข้างาน CAMT Nextopia ของคุณพร้อมแล้ว";
  const slotLine = p.slot ? `รอบเยี่ยมชมที่ลงทะเบียน: ${p.slot}` : "";
  const text = [
    `สวัสดีคุณ ${p.name}`,
    "",
    "ขอบคุณที่ลงทะเบียนร่วมงาน CAMT CMU Open House 2026 — CAMT Nextopia: Design Your Future",
    "วันที่ 12–13 พฤศจิกายน 2569 ณ วิทยาลัยศิลปะ สื่อ และเทคโนโลยี มหาวิทยาลัยเชียงใหม่",
    slotLine,
    "",
    "วิธีรับตั๋วเข้างาน",
    variant === "full" ? `1) เปิดลิงก์ ${url}` : "1) เปิดเว็บ CAMT Nextopia (ตามลิงก์ที่ประกาศในช่องทางของงาน)",
    `2) กด "เข้าสู่ระบบด้วย Google" โดยใช้อีเมล ${p.email} (ต้องเป็นอีเมลเดียวกับที่ลงทะเบียนไว้)`,
    "3) จะเห็นตั๋ว QR ของคุณ นำไปแสดงให้เจ้าหน้าที่สแกนที่จุดลงทะเบียนในวันงาน",
    "",
    ...(variant === "plain" ? [] : [
      `อีเมลนี้แนบภาพ QR ตั๋วของคุณมาด้วย (ไฟล์ ticket-${p.code}.png) บันทึกไว้แสดงให้เจ้าหน้าที่สแกนได้เช่นกัน`,
      "หากอีเมลนี้เข้าไปอยู่ในโฟลเดอร์สแปม กรุณากด “ไม่ใช่จดหมายขยะ” เพื่อให้เห็นภาพ QR ได้ครบ",
    ]),
    "",
    `รหัสตั๋วของคุณ: ${p.code}`,
    "",
    "CAMT Nextopia",
  ].filter((l) => l !== undefined).join("\n");

  const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ตั๋วเข้างาน CAMT Nextopia</title></head><body style="margin:0;background:#f3f4f8;font-family:Sarabun,'Segoe UI',Arial,sans-serif;color:#1e2a44">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">ตั๋วเข้างานของคุณพร้อมแล้ว พร้อมภาพ QR สำหรับสแกนที่จุดลงทะเบียน</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td bgcolor="#ea580c" style="background-color:#ea580c;background-image:linear-gradient(135deg,#ea580c,#f59e0b);padding:24px;text-align:center;color:#fff">
<div style="font-size:12px;letter-spacing:.2em;opacity:.9">CAMT CMU OPEN HOUSE 2026</div>
<div style="font-size:26px;font-weight:800;margin-top:4px">CAMT Nextopia</div>
<div style="font-size:13px;margin-top:2px;opacity:.95">Design Your Future · 12–13 พ.ย. 2569</div></td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 12px;font-size:16px">สวัสดีคุณ <b>${esc(p.name)}</b></p>
<p style="margin:0 0 12px;font-size:15px;line-height:1.6">ตั๋วเข้างานของคุณพร้อมแล้ว ${p.slot ? `รอบเยี่ยมชมที่ลงทะเบียน: <b>${esc(p.slot)}</b>` : ""}</p>
<div style="text-align:center;margin:0 0 16px">
<div style="display:inline-block;border:2px solid #f1d9cc;border-radius:16px;padding:10px;background:#fff">
<img src="${qrSrc}" width="240" height="240" alt="QR ตั๋วเข้างาน" style="display:block;width:240px;height:240px"></div>
<p style="margin:8px 0 0;font-size:13px;color:#64708a">แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียนในวันงาน</p>
<p style="margin:6px 0 0;font-size:12px;line-height:1.5;color:#94a3b8">ไม่เห็นภาพ QR? กด “แสดงรูปภาพ” ที่ด้านบนของอีเมล หรือเปิดไฟล์แนบ ticket-${esc(p.code)}.png${variant === "full" ? " หรือใช้ลิงก์ด้านล่าง" : ""}</p></div>
<p style="margin:0 0 6px;font-size:14px;line-height:1.6;color:#475569">หรือเข้าเว็บ CAMT Nextopia${variant === "full" ? "" : " (ตามลิงก์ที่ประกาศในช่องทางของงาน)"} แล้วเข้าสู่ระบบด้วย Google โดยใช้อีเมล <b>${esc(p.email)}</b> (ต้องเป็นอีเมลเดียวกับที่ลงทะเบียนไว้) จะเห็นตั๋วใบเดียวกันนี้</p>
${variant === "full" ? `<p style="text-align:center;margin:12px 0 16px"><a href="${esc(url)}" style="display:inline-block;background:#f15a24;color:#fff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 32px;border-radius:12px">เปิดตั๋วของฉัน</a></p>` : ""}
<p style="margin:0;text-align:center;font-size:13px;color:#64708a">รหัสตั๋ว <b style="font-family:monospace;letter-spacing:.2em;color:#1e2a44">${esc(p.code)}</b></p>
</td></tr>
<tr><td style="padding:14px 24px;background:#f8fafc;text-align:center;font-size:12px;color:#94a3b8">วิทยาลัยศิลปะ สื่อ และเทคโนโลยี มหาวิทยาลัยเชียงใหม่</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html: variant === "plain" ? "" : html, text };
}
