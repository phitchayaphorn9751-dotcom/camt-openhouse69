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

// ใช้การเชื่อมต่อ SMTP ร่วมกัน (pool) ไม่เปิดการเชื่อมต่อ+ล็อกอินใหม่ทุกฉบับ ส่งได้เร็วขึ้นหลายเท่า (เดิมฉบับละ ~3.5 วินาที)
let cached: ReturnType<typeof nodemailer.createTransport> | null = null;
function transport() {
  if (process.env.MAIL_DRY_RUN === "1") return nodemailer.createTransport({ jsonTransport: true });
  if (cached) return cached;
  cached = nodemailer.createTransport({
    host: process.env.MAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.MAIL_PORT || 465),
    secure: Number(process.env.MAIL_PORT || 465) === 465,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD },
    pool: true, maxConnections: 1, maxMessages: 100,
  });
  return cached;
}

/** ภาพ QR ตั๋ว (PNG) ของรหัสนั้น ใช้แนบอีเมลและแสดงในตัวอีเมล */
export const ticketQrPng = (code: string) => QRCode.toBuffer(qrPayload(code), { width: 560, margin: 2, errorCorrectionLevel: "M", type: "png" });
export const ticketQrDataUrl = (code: string) => QRCode.toDataURL(qrPayload(code), { width: 560, margin: 2, errorCorrectionLevel: "M" });
export const QR_CID = "ticket-qr@nextopia";
/** ภาพ QR ของลิงก์ใดๆ (เช่น ลิงก์ LINE OpenChat) */
export const urlQrPng = (url: string) => QRCode.toBuffer(url, { width: 560, margin: 2, errorCorrectionLevel: "M", type: "png" });
export const urlQrDataUrl = (url: string) => QRCode.toDataURL(url, { width: 560, margin: 2, errorCorrectionLevel: "M" });

/** รูปแบบอีเมลสำหรับทดสอบหาสาเหตุสแปม: full = ครบ / nolink = ไม่มีลิงก์เว็บ / plain = ข้อความล้วน (ไม่มี HTML ไม่มีภาพ ไม่มีลิงก์) */
export type MailVariant = "full" | "nolink" | "plain";

export type MailAttachment = { filename: string; content: Buffer; cid?: string; contentType?: string; contentDisposition?: "inline" | "attachment" };

export async function sendMail(opts: { to: string; subject: string; html: string; text: string; attachments?: MailAttachment[] }) {
  const name = process.env.MAIL_FROM_NAME || "CAMT Nextopia";
  const { html, ...rest } = opts;
  return transport().sendMail({ from: `"${name}" <${mailSender()}>`, replyTo: mailSender(), ...rest, ...(html ? { html } : {}) });
}


/** ข้อความในอีเมลที่แอดมินแก้ได้ผ่านหน้าเว็บ ใส่ {ชื่อ} {อีเมล} {รหัส} {รอบ} ในข้อความได้ */
export type MailTemplate = {
  subject: string; brandLine: string; title: string; tagline: string;
  greeting: string; intro: string; qrNote: string; checkinSteps: string; mapUrl: string; mapLabel: string; footer: string;
  // อีเมลรวม (อีเมลเดียวมีหลายคน): ใช้หัวเรื่อง/ทักทาย/หัว-ท้ายตามอีเมลคนเดียว เพิ่มแค่ข้อความหลักกับคำแนะนำ
  // ใส่ {จำนวน} {อีเมล} {ชื่อ} (ทุกชื่อ) ได้ · familyTips = หนึ่งบรรทัดต่อหนึ่งข้อ
  familyIntro: string; familyTips: string;
};
/** ลิงก์ Google Maps ไป CAMT มช. (ค้นหาชื่อวิทยาลัย) แอดมินเปลี่ยนเป็นลิงก์แชร์ตำแหน่งที่ต้องการได้ในเทมเพลต */
export const MAP_URL = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("วิทยาลัยศิลปะ สื่อ และเทคโนโลยี มหาวิทยาลัยเชียงใหม่");

export const DEFAULT_TEMPLATE: MailTemplate = {
  subject: "ตั๋วเข้างาน CAMT Nextopia ของคุณพร้อมแล้ว",
  brandLine: "CAMT CMU OPEN HOUSE 2026",
  title: "CAMT Nextopia",
  tagline: "Design Your Future · 12–13 พ.ย. 2569",
  greeting: "สวัสดีคุณ {ชื่อ}",
  intro: "ขอต้อนรับท่านเข้าสู่ CAMT CMU OPEN HOUSE 2026 “CAMT Nextopia”\nรอบเยี่ยมชมที่ลงทะเบียน: {รอบ}",
  qrNote: "แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียนในวันงาน",
  checkinSteps: `ขั้นตอนการ Check-in หน้างาน
- ลงทะเบียนที่ **หอประชุมมหาวิทยาลัยเชียงใหม่** ตามวันและรอบเวลาที่ลงทะเบียนไว้ **ก่อนเดินทางมายัง CAMT**
- แสดง QR Code ที่แนบมาในอีเมลฉบับนี้ ต่อเจ้าหน้าที่ ณ จุดลงทะเบียน เพื่อ Check-in เข้าร่วมกิจกรรม
- จากนั้นขึ้น **รถแดงของ CAMT** ที่รออยู่ที่หอประชุม เพื่อนั่งไปส่งที่ CAMT {แผนที่}

หมายเหตุ: กรุณาเก็บอีเมลฉบับนี้ไว้ และเตรียม QR Code ให้พร้อมสำหรับแสดงต่อเจ้าหน้าที่ในวันเข้าร่วมกิจกรรม เพื่อความสะดวกรวดเร็วในการ Check-in`,
  mapUrl: MAP_URL,
  mapLabel: "📍 แผนที่ไป CAMT มช.",
  footer: "วิทยาลัยศิลปะ สื่อ และเทคโนโลยี มหาวิทยาลัยเชียงใหม่",
  familyIntro: "อีเมลฉบับนี้รวมบัตรเข้างานของผู้เข้าร่วมทั้ง {จำนวน} ท่านที่ลงทะเบียนด้วยอีเมล {อีเมล} แต่ละท่านใช้ QR ของตัวเองสแกนที่จุดลงทะเบียนในวันงาน",
  familyTips: "แนะนำให้แคปภาพหน้าจอ (Screenshot) QR Code ของแต่ละท่านเก็บไว้ในอัลบั้มรูปมือถือ เผื่อสัญญาณอินเทอร์เน็ตหน้างานหนาแน่น\nหรือส่งต่ออีเมลนี้/ส่งต่อภาพ QR เข้า LINE ให้น้องแต่ละคนเปิดจากมือถือตัวเอง",
};
export const TEMPLATE_KEYS = Object.keys(DEFAULT_TEMPLATE) as (keyof MailTemplate)[];

/** รวมค่าที่บันทึกไว้กับค่าเริ่มต้น (ช่องว่างหรือไม่มี = ใช้ค่าเริ่มต้น) */
export function mergeTemplate(raw: unknown): MailTemplate {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_TEMPLATE };
  for (const k of TEMPLATE_KEYS) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) out[k] = v.trim().slice(0, k === "familyTips" || k === "checkinSteps" ? 3000 : 600);
  }
  return out;
}

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const nl2br = (s: string) => esc(s).replace(/\n/g, "<br>");

/** **ตัวหนา** ในข้อความ (หลัง escape แล้ว) */
const MAP_TOKEN = "{แผนที่}";
let _mapLabel = "📍 แผนที่ไป CAMT มช.";
const mapLinkHtml = (u: string) => `<a href="${esc(u)}" style="color:#c2410c;text-decoration:underline;font-weight:700">${esc(_mapLabel)}</a>`;
/** **ตัวหนา** และ {แผนที่} (ลิงก์ขีดเส้นใต้ “แผนที่ไป CAMT มช.” ต่อท้ายข้อความ) ในข้อความที่ escape แล้ว */
let _mapHref = MAP_URL;
const boldInline = (h: string) => h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(MAP_TOKEN).join(mapLinkHtml(_mapHref));

/**
 * ข้อความ "ขั้นตอน Check-in" ที่แอดมินแก้ได้ → HTML กล่องเน้น
 * รูปแบบ: บรรทัดที่ขึ้นต้นด้วย "- " = ข้อ (bullet) · บรรทัดเวลา เช่น "13:00–14:30 น.  รายละเอียด" (เว้นวรรคตั้งแต่ 2 ตัว) = ตารางกำหนดการ
 * บรรทัดที่ขึ้นต้นว่า "หมายเหตุ" = ตัวเล็ก · บรรทัดแรกหลังเว้นบรรทัด = หัวข้อ · **ข้อความ** = ตัวหนา
 */
export function stepsHtml(raw: string, mapHref = MAP_URL): string {
  _mapHref = mapHref;
  const lines = raw.replace(/\r/g, "").split("\n").map((l) => l.trim());
  const sched = /^(\d{1,2}[:.]\d{2}\s*[–-]\s*\d{1,2}[:.]\d{2}\s*น?\.?)(?:\s{2,}|\t)(.+)$/;
  let out = "", mode: "" | "ul" | "tb" = "", afterBlank = true;
  const close = () => { if (mode === "ul") out += "</ul>"; if (mode === "tb") out += "</table>"; mode = ""; };
  for (const l of lines) {
    if (!l) { close(); afterBlank = true; continue; }
    const m = sched.exec(l);
    if (/^[-•]\s+/.test(l)) {
      if (mode !== "ul") { close(); out += '<ul style="margin:6px 0 8px;padding-left:20px;font-size:14px;line-height:1.7;color:#1e2a44">'; mode = "ul"; }
      out += `<li>${boldInline(esc(l.replace(/^[-•]\s+/, "")))}</li>`;
    } else if (m) {
      if (mode !== "tb") { close(); out += '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 8px;font-size:14px;line-height:1.6;color:#1e2a44">'; mode = "tb"; }
      out += `<tr><td style="padding:2px 14px 2px 0;white-space:nowrap;font-weight:700;vertical-align:top">${esc(m[1])}</td><td style="padding:2px 0">${boldInline(esc(m[2]))}</td></tr>`;
    } else if (/^หมายเหตุ/.test(l)) {
      close(); out += `<p style="margin:10px 0 0;font-size:12.5px;line-height:1.6;color:#64708a">${boldInline(esc(l))}</p>`;
    } else if (afterBlank) {
      close(); out += `<p style="margin:${out ? "14px" : "0"} 0 4px;font-size:15px;font-weight:800;color:#c2410c">${boldInline(esc(l))}</p>`;
    } else {
      close(); out += `<p style="margin:2px 0 6px;font-size:14px;font-weight:600;color:#1e2a44">${boldInline(esc(l))}</p>`;
    }
    afterBlank = false;
  }
  close();
  return out;
}
const stepsBox = (raw: string, mapHref: string) => (raw.trim() ? `<div style="margin:0 0 16px;padding:14px 16px;border:1px solid #fcd9b6;border-left:4px solid #ff7a00;border-radius:12px;background:#fff8f1;text-align:left">${stepsHtml(raw, safeMap(mapHref))}</div>` : "");
const safeMap = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : MAP_URL);
// ลิงก์แผนที่แบบข้อความขีดเส้นใต้ (ไม่มีกรอบ) ใต้กล่องขั้นตอน — แสดงเมื่อข้อความขั้นตอนไม่ได้ใส่ {แผนที่} ไว้เอง
const mapLine = (raw: string, u: string) => (raw.includes(MAP_TOKEN) ? "" : `<p style="text-align:center;margin:0 0 18px;font-size:17px">${mapLinkHtml(safeMap(u))}</p>`);
const mapText = (raw: string, u: string) => (raw.includes(MAP_TOKEN) ? [] : [`${_mapLabel.replace(/^📍\s*/, "")}: ${safeMap(u)}`, ""]);
const stepsText = (raw: string, u: string) => (raw.trim() ? [raw.replace(/\*\*/g, "").split(MAP_TOKEN).join(`(แผนที่: ${safeMap(u)})`).trim(), ""] : []);

/** อีเมลแจ้งผู้สมัคร: ตั๋วเข้างานพร้อมแล้ว พร้อมภาพ QR (ข้อความแก้ได้ผ่านหน้าเว็บ) */
export function ticketEmail(
  p: { name: string; email: string; code: string; slot?: string | null },
  qrSrc: string = `cid:${QR_CID}`,
  variant: MailVariant = defaultVariant(),
  tpl: MailTemplate = DEFAULT_TEMPLATE,
) {
  const url = siteUrl();
  const vars: Record<string, string> = { "{ชื่อ}": p.name, "{อีเมล}": p.email, "{รหัส}": p.code, "{รอบ}": p.slot || "ยังไม่ระบุ" };
  // ไม่มีรอบเวลา: ตัดประโยค "รอบเยี่ยมชมที่ลงทะเบียน: {รอบ}" ออก ไม่ให้ขึ้น "ยังไม่ระบุ"
  const pre = (t: string) => (p.slot ? t : t.replace(/\s*รอบเยี่ยมชมที่ลงทะเบียน:\s*\{รอบ\}/g, ""));
  const fill = (t: string) => Object.entries(vars).reduce((acc, [k, v]) => acc.split(k).join(v), pre(t));
  const T = Object.fromEntries(TEMPLATE_KEYS.map((k) => [k, fill(tpl[k])])) as MailTemplate;
  _mapLabel = T.mapLabel;

  const text = [
    T.greeting, "",
    T.intro, "",
    ...(variant === "full" ? [`ลิงก์: ${url}`, ""] : []),
    ...(variant === "plain" ? [] : [T.qrNote, `(แนบภาพ QR มาในอีเมลนี้ ไฟล์ ticket-${p.code}.png)`, ""]),
    ...stepsText(T.checkinSteps, T.mapUrl),
    ...mapText(T.checkinSteps, T.mapUrl),
    `รหัสตั๋วของคุณ: ${p.code}`, "",
    T.title,
  ].join("\n");

  const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(T.title)}</title></head><body style="margin:0;background:#f3f4f8;font-family:Sarabun,'Segoe UI',Arial,sans-serif;color:#1e2a44">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(T.intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td bgcolor="#ea580c" style="background-color:#ea580c;background-image:linear-gradient(135deg,#ea580c,#f59e0b);padding:24px;text-align:center;color:#fff">
<div style="font-size:12px;letter-spacing:.2em;opacity:.9">${esc(T.brandLine)}</div>
<div style="font-size:26px;font-weight:800;margin-top:4px">${esc(T.title)}</div>
<div style="font-size:13px;margin-top:2px;opacity:.95">${esc(T.tagline)}</div></td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 12px;font-size:16px;font-weight:700">${nl2br(T.greeting)}</p>
<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${nl2br(T.intro)}</p>
<div style="text-align:center;margin:0 0 16px">
<div style="display:inline-block;border:2px solid #f1d9cc;border-radius:16px;padding:10px;background:#fff">
<img src="${qrSrc}" width="240" height="240" alt="QR ตั๋วเข้างาน" style="display:block;width:240px;height:240px">
<div style="margin-top:6px;font-size:13px;color:#64708a">รหัสตั๋ว <b style="font-family:monospace;letter-spacing:.2em;color:#1e2a44">${esc(p.code)}</b></div></div>
<p style="margin:8px 0 0;font-size:13px;color:#64708a">${nl2br(T.qrNote)}</p></div>
${stepsBox(T.checkinSteps, T.mapUrl)}
${mapLine(T.checkinSteps, T.mapUrl)}
${variant === "full" ? `<p style="text-align:center;margin:12px 0 16px"><a href="${esc(url)}" style="display:inline-block;background:#ff7a00;color:#fff;text-decoration:none;font-weight:700;font-size:16px;padding:14px 32px;border-radius:12px">เปิดตั๋วของฉัน</a></p>` : ""}
</td></tr>
<tr><td style="padding:14px 24px;background:#f8fafc;text-align:center;font-size:12px;color:#94a3b8">${nl2br(T.footer)}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: T.subject, html: variant === "plain" ? "" : html, text };
}

/** ลิงก์ส่วนตัวของบัตรแต่ละคน (เปิดดูบัตร+QR ได้เลยโดยไม่ต้องล็อกอิน ลิงก์เซ็นกำกับด้วยลายเซ็นเดียวกับ QR) */
export const ticketLink = (code: string) => `${siteUrl()}/t/${encodeURIComponent(qrPayload(code))}`;
export const familyCid = (i: number) => `ticket-qr-${i}@nextopia`;

/**
 * อีเมลฉบับเดียวสำหรับอีเมลที่ลงทะเบียนหลายคน (ผู้ปกครองสมัครให้ลูกหลายคน):
 * หัวเรื่องบอกจำนวนคน · การ์ดแยกรายคน (ชื่อ รหัส รอบ QR ใต้ชื่อ) · ลิงก์ส่วนตัวต่อคน (เมื่อ variant = full) · คำแนะนำแคปหน้าจอ/ส่งต่อ LINE
 * ข้อความหัว-ท้ายใช้ค่าจากเทมเพลต (brandLine/title/tagline/footer) ส่วนเนื้อหารายคนเป็นข้อความตายตัว
 */
export function familyTicketEmail(
  people: { name: string; code: string; slot?: string | null }[],
  email: string,
  variant: MailVariant = defaultVariant(),
  tpl: MailTemplate = DEFAULT_TEMPLATE,
) {
  const n = people.length;
  const T = tpl;
  _mapLabel = T.mapLabel;
  const names = n > 1 ? `${people.slice(0, -1).map((p) => p.name).join(", ")} และ ${people[n - 1].name}` : people[0]?.name ?? "";
  const vars: [string, string][] = [["{จำนวน}", String(n)], ["{อีเมล}", email], ["{ชื่องาน}", T.title], ["{ชื่อ}", names], ["{รหัส}", people.map((p) => p.code).join(", ")], ["{รอบ}", "ตามบัตรของแต่ละท่าน"]];
  const fill = (t: string) => vars.reduce((acc, [k, v]) => acc.split(k).join(v), t);
  // หัวเรื่องและคำทักทายใช้ตามอีเมลคนเดียว (ถ้าหัวเรื่องไม่ได้ใส่ {จำนวน} จะต่อท้ายจำนวนคนให้)
  const subject = fill(T.subject) + (T.subject.includes("{จำนวน}") ? "" : ` (${n} ท่าน)`);
  const greeting = fill(T.greeting);
  const intro = fill(T.familyIntro);
  const tips = fill(T.familyTips).split("\n").map((x) => x.trim()).filter(Boolean);

  const text = [
    greeting, "", intro, "",
    ...people.flatMap((p, i) => [`${i + 1}. ${p.name}`, `   รหัสตั๋ว: ${p.code}`, ...(p.slot ? [`   รอบเยี่ยมชม: ${p.slot}`] : []), ...(variant === "full" ? [`   ลิงก์บัตร: ${ticketLink(p.code)}`] : []), ...(variant === "plain" ? [] : [`   (แนบภาพ QR: ticket-${p.code}.png)`]), ""]),
    ...stepsText(fill(T.checkinSteps), T.mapUrl),
    ...mapText(T.checkinSteps, T.mapUrl),
    ...tips.map((t) => `• ${t}`), "", T.title,
  ].join("\n");

  const cards = people.map((p, i) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px;border:2px solid #f1d9cc;border-radius:16px"><tr><td style="padding:16px;text-align:center">
<div style="font-size:12px;color:#64708a">ท่านที่ ${i + 1} จาก ${n}</div>
<div style="font-size:18px;font-weight:800;margin-top:2px">${esc(p.name)}</div>
${p.slot ? `<div style="font-size:13px;color:#64708a;margin-top:2px">รอบเยี่ยมชม ${esc(p.slot)}</div>` : ""}
<div style="margin:12px 0 6px"><img src="cid:${familyCid(i)}" width="200" height="200" alt="QR ของ ${esc(p.name)}" style="display:inline-block;width:200px;height:200px"></div>
<div style="font-size:13px;color:#64708a">รหัสตั๋ว <b style="font-family:monospace;letter-spacing:.2em;color:#1e2a44">${esc(p.code)}</b></div>
${variant === "full" ? `<p style="margin:10px 0 0"><a href="${esc(ticketLink(p.code))}" style="display:inline-block;background:#ff7a00;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:10px 22px;border-radius:10px">เปิดบัตรของ ${esc(p.name)}</a></p>` : ""}
</td></tr></table>`).join("");

  const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head><body style="margin:0;background:#f3f4f8;font-family:Sarabun,'Segoe UI',Arial,sans-serif;color:#1e2a44">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td bgcolor="#ea580c" style="background-color:#ea580c;background-image:linear-gradient(135deg,#ea580c,#f59e0b);padding:24px;text-align:center;color:#fff">
<div style="font-size:12px;letter-spacing:.2em;opacity:.9">${esc(T.brandLine)}</div>
<div style="font-size:26px;font-weight:800;margin-top:4px">${esc(T.title)}</div>
<div style="font-size:13px;margin-top:2px;opacity:.95">${esc(T.tagline)}</div></td></tr>
<tr><td style="padding:24px">
<p style="margin:0 0 12px;font-size:16px;font-weight:700">${nl2br(greeting)}</p>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${nl2br(intro)}</p>
${cards}
${stepsBox(fill(T.checkinSteps), T.mapUrl)}
${mapLine(T.checkinSteps, T.mapUrl)}
<div style="background:#fff7ed;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.6;color:#7c2d12"><b>คำแนะนำสำหรับผู้ปกครอง</b><ul style="margin:6px 0 0;padding-left:18px">${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
</td></tr>
<tr><td style="padding:14px 24px;background:#f8fafc;text-align:center;font-size:12px;color:#94a3b8">${nl2br(T.footer)}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html: variant === "plain" ? "" : html, text };
}
