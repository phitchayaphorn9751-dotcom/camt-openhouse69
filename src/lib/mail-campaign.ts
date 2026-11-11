import { db } from "@/lib/db";
import { esc, nl2br } from "@/lib/mail";
import { getMailTemplate } from "@/lib/mail-template";

/**
 * อีเมลประกาศหัวข้อใหม่ (นอกจากตั๋วเข้างาน): ข้อความ + ปุ่มลิงก์ + ภาพ QR ของลิงก์นั้น (ใช้ส่งลิงก์ LINE OpenChat)
 * ตั้งค่าเก็บใน settings key "mail_campaign:openchat" · สถานะการส่งต่อคนเก็บใน participants.extra.mailC.openchat
 */
export const CAMPAIGN_KEY = "openchat";
export const CAMPAIGN_CID = "campaign-qr@nextopia";
export type Campaign = { subject: string; body: string; linkLabel: string; linkUrl: string; qrNote: string; qrImage: string };
export const DEFAULT_CAMPAIGN: Campaign = {
  subject: "เชิญเข้ากลุ่ม OpenChat ของงาน CAMT CMU OPEN HOUSE 2026",
  body: "ขอเชิญเข้าร่วมกลุ่ม OpenChat ของงาน CAMT CMU OPEN HOUSE 2026\nเพื่อรับข่าวสาร ประกาศ และสอบถามข้อมูลจากทีมงาน",
  linkLabel: "เข้าร่วม OpenChat",
  linkUrl: "",
  qrNote: "หรือสแกน QR นี้ด้วยแอป LINE",
  qrImage: "", // รูป QR ที่อัปโหลดเอง (data URL png/jpg ≤ 400KB) ว่าง = ระบบสร้าง QR จากลิงก์ให้
};
const cut = (v: unknown, n: number, d: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : d);
export const mergeCampaign = (raw: unknown): Campaign => {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const url = typeof o.linkUrl === "string" ? o.linkUrl.trim().slice(0, 500) : "";
  return {
    subject: cut(o.subject, 200, DEFAULT_CAMPAIGN.subject), body: cut(o.body, 1500, DEFAULT_CAMPAIGN.body),
    linkLabel: cut(o.linkLabel, 60, DEFAULT_CAMPAIGN.linkLabel), qrNote: cut(o.qrNote, 200, DEFAULT_CAMPAIGN.qrNote),
    linkUrl: /^https?:\/\//i.test(url) ? url : "",
    qrImage: typeof o.qrImage === "string" && o.qrImage.length <= 400_000 && /^data:image\/(png|jpe?g);base64,[A-Za-z0-9+/=]+$/.test(o.qrImage) ? o.qrImage : "",
  };
};
export async function getCampaign(): Promise<Campaign> {
  const { data } = await db().from("settings").select("value").eq("key", `mail_campaign:${CAMPAIGN_KEY}`).maybeSingle();
  return mergeCampaign(data?.value);
}

/** อีเมลประกาศ: หัวส้ม (ชื่องานจากเทมเพลต) → ข้อความ → ปุ่มลิงก์ → QR → ลิงก์ตัวอักษร (ไว้คัดลอก) → ท้ายอีเมล */
export async function campaignEmail(c: Campaign, qrSrc = `cid:${CAMPAIGN_CID}`) {
  const T = await getMailTemplate();
  const url = c.linkUrl;
  const text = [c.body, "", `${c.linkLabel}: ${url}`, "", T.title].join("\n");
  const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.subject)}</title></head><body style="margin:0;background:#f3f4f8;font-family:Sarabun,'Segoe UI',Arial,sans-serif;color:#1e2a44">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td bgcolor="#ea580c" style="background-color:#ea580c;background-image:linear-gradient(135deg,#ea580c,#f59e0b);padding:24px;text-align:center;color:#fff">
<div style="font-size:12px;letter-spacing:.2em;opacity:.9">${esc(T.brandLine)}</div>
<div style="font-size:26px;font-weight:800;margin-top:4px">${esc(T.title)}</div>
<div style="font-size:13px;margin-top:2px;opacity:.95">${esc(T.tagline)}</div></td></tr>
<tr><td style="padding:24px;text-align:center">
<p style="margin:0 0 16px;font-size:16px;line-height:1.7;text-align:left">${nl2br(c.body)}</p>
<p style="margin:0 0 18px"><a href="${esc(url)}" style="display:inline-block;background:#06c755;color:#fff;text-decoration:none;font-weight:800;font-size:17px;padding:14px 32px;border-radius:12px">${esc(c.linkLabel)}</a></p>
<div style="display:inline-block;border:2px solid #d9efe2;border-radius:16px;padding:10px;background:#fff"><img src="${qrSrc}" width="220" height="220" alt="QR ${esc(c.linkLabel)}" style="display:block;width:220px;height:220px"></div>
<p style="margin:8px 0 14px;font-size:13px;color:#64708a">${nl2br(c.qrNote)}</p>
<p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;word-break:break-all">${esc(url)}</p>
</td></tr>
<tr><td style="padding:14px 24px;background:#f8fafc;text-align:center;font-size:12px;color:#94a3b8">${nl2br(T.footer)}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: c.subject, html, text };
}

/** แปลง data URL ของรูป QR เป็นไฟล์แนบอีเมล (ไม่มีรูปอัปโหลด = null) */
export function qrImageAttachment(c: Campaign) {
  const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(c.qrImage);
  if (!m) return null;
  const ext = m[1] === "png" ? "png" : "jpg";
  return { filename: `qr-openchat.${ext}`, content: Buffer.from(m[2], "base64"), cid: CAMPAIGN_CID, contentType: ext === "png" ? "image/png" : "image/jpeg", contentDisposition: "inline" as const };
}
