import { db } from "@/lib/db";
import { esc, nl2br } from "@/lib/mail";
import { getMailTemplate } from "@/lib/mail-template";

/**
 * อีเมลประกาศ (นอกจากตั๋วเข้างาน): ข้อความ + ปุ่มลิงก์ (ไม่บังคับ) + ภาพ QR (ไม่บังคับ: อัปโหลดเอง หรือให้ระบบสร้างจากลิงก์)
 * ใช้ส่งประกาศอะไรก็ได้ เช่น ลิงก์ LINE OpenChat · ตั้งค่าเก็บใน settings key "mail_campaign" · สถานะการส่งต่อคนเก็บใน participants.extra.mailC[id]
 * id = ตัวระบุ "ประกาศครั้งนี้" เริ่มประกาศใหม่ = id ใหม่ ทุกคนกลับเป็นยังไม่ได้รับ (ประวัติของประกาศเก่ายังอยู่)
 */
export const CAMPAIGN_CID = "campaign-qr@nextopia";
export type Campaign = { id: string; name: string; subject: string; body: string; linkLabel: string; linkUrl: string; qrNote: string; qrImage: string };
export const DEFAULT_CAMPAIGN: Campaign = {
  id: "openchat",
  name: "เทมเพลตประกาศ",
  subject: "ประกาศจาก CAMT CMU OPEN HOUSE 2026",
  body: "สวัสดีค่ะ/ครับ\nขอแจ้งข่าวสารจากทีมงาน CAMT CMU OPEN HOUSE 2026",
  linkLabel: "เปิดลิงก์",
  linkUrl: "",
  qrNote: "หรือสแกน QR นี้",
  qrImage: "", // รูป QR ที่อัปโหลดเอง (data URL png/jpg ≤ 400KB) ว่าง = ระบบสร้างจากลิงก์ให้
};
const cut = (v: unknown, n: number, d: string) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : d);
export const mergeCampaign = (raw: unknown): Campaign => {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const url = typeof o.linkUrl === "string" ? o.linkUrl.trim().slice(0, 500) : "";
  return {
    id: typeof o.id === "string" && /^[a-z0-9_-]{1,30}$/.test(o.id) ? o.id : DEFAULT_CAMPAIGN.id,
    name: cut(o.name, 80, DEFAULT_CAMPAIGN.name),
    subject: cut(o.subject, 200, DEFAULT_CAMPAIGN.subject), body: cut(o.body, 1500, DEFAULT_CAMPAIGN.body),
    linkLabel: cut(o.linkLabel, 60, DEFAULT_CAMPAIGN.linkLabel), qrNote: cut(o.qrNote, 200, DEFAULT_CAMPAIGN.qrNote),
    linkUrl: /^https?:\/\//i.test(url) ? url : "",
    qrImage: typeof o.qrImage === "string" && o.qrImage.length <= 400_000 && /^data:image\/(png|jpe?g);base64,[A-Za-z0-9+/=]+$/.test(o.qrImage) ? o.qrImage : "",
  };
};
export const newCampaignId = () => `c${Date.now().toString(36)}`;

/**
 * เทมเพลตประกาศหลายอัน เก็บเป็นรายการใน settings key "mail_campaign_list" (แต่ละอันมี id ของตัวเอง)
 * สถานะการส่งต่อคนผูกกับ id นี้ (participants.extra.mailC[id]) จึงแยกกันต่อเทมเพลต
 * ครั้งแรกที่ยังไม่มีรายการ: ย้ายค่าเดิม (รุ่นก่อนมีประกาศชุดเดียว) เข้ามาเป็นเทมเพลตแรก โดยคง id เดิมไว้ ประวัติการส่งจึงไม่หาย
 */
const LIST_KEY = "mail_campaign_list";
async function readList(): Promise<Campaign[]> {
  const sb = db();
  const { data } = await sb.from("settings").select("value").eq("key", LIST_KEY).maybeSingle();
  if (Array.isArray(data?.value)) return (data.value as unknown[]).map(mergeCampaign);
  const { data: legacy } = await sb.from("settings").select("key, value").in("key", ["mail_campaign", "mail_campaign:openchat"]);
  const old = legacy?.find((r) => r.key === "mail_campaign") ?? legacy?.find((r) => r.key === "mail_campaign:openchat");
  const list = old?.value ? [mergeCampaign({ ...(old.value as object), name: (old.value as { name?: string }).name ?? "OpenChat — CAMT’Roblox Competition" })] : [];
  await sb.from("settings").upsert({ key: LIST_KEY, value: list });
  return list;
}
const writeList = async (list: Campaign[]) => db().from("settings").upsert({ key: LIST_KEY, value: list });
export const listCampaigns = readList;
export async function getCampaign(id?: string): Promise<Campaign | null> {
  const list = await readList();
  return (id ? list.find((c) => c.id === id) : list[0]) ?? null;
}
/** บันทึกเทมเพลต (มี id อยู่แล้ว = แก้ · ยังไม่มี = เพิ่มท้ายรายการ) */
export async function saveCampaign(c: Campaign): Promise<Campaign> {
  const list = await readList();
  const i = list.findIndex((x) => x.id === c.id);
  if (i >= 0) list[i] = c; else list.push(c);
  await writeList(list);
  return c;
}
export async function createCampaign(base?: Campaign): Promise<Campaign> {
  const c = mergeCampaign({ ...(base ?? DEFAULT_CAMPAIGN), id: newCampaignId(), name: base ? `${base.name} (สำเนา)` : "เทมเพลตใหม่" });
  return saveCampaign(c);
}
export async function deleteCampaign(id: string): Promise<void> {
  const list = await readList();
  await writeList(list.filter((c) => c.id !== id));
}

/** มี QR ในอีเมลหรือไม่: อัปโหลดรูปเอง หรือมีลิงก์ให้สร้าง */
export const hasQr = (c: Campaign) => !!c.qrImage || !!c.linkUrl;

/** แปลง data URL ของรูป QR เป็นไฟล์แนบอีเมล (ไม่มีรูปอัปโหลด = null) */
export function qrImageAttachment(c: Campaign) {
  const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(c.qrImage);
  if (!m) return null;
  const ext = m[1] === "png" ? "png" : "jpg";
  return { filename: `qr-announce.${ext}`, content: Buffer.from(m[2], "base64"), cid: CAMPAIGN_CID, contentType: ext === "png" ? "image/png" : "image/jpeg", contentDisposition: "inline" as const };
}

/** อีเมลประกาศ: หัวส้ม (ชื่องานจากเทมเพลต) → ข้อความ → ปุ่มลิงก์ (ถ้ามี) → QR (ถ้ามี) → ลิงก์ตัวอักษร → ท้ายอีเมล */
export async function campaignEmail(c: Campaign, qrSrc: string | null = hasQr(c) ? `cid:${CAMPAIGN_CID}` : null) {
  const T = await getMailTemplate();
  const url = c.linkUrl;
  const text = [c.body, ...(url ? ["", `${c.linkLabel}: ${url}`] : []), "", T.title].join("\n");
  const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.subject)}</title></head><body style="margin:0;background:#f3f4f8;font-family:Sarabun,'Segoe UI',Arial,sans-serif;color:#1e2a44">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td bgcolor="#ea580c" style="background-color:#ea580c;background-image:linear-gradient(135deg,#ea580c,#f59e0b);padding:24px;text-align:center;color:#fff">
<div style="font-size:12px;letter-spacing:.2em;opacity:.9">${esc(T.brandLine)}</div>
<div style="font-size:26px;font-weight:800;margin-top:4px">${esc(T.title)}</div>
<div style="font-size:13px;margin-top:2px;opacity:.95">${esc(T.tagline)}</div></td></tr>
<tr><td style="padding:24px;text-align:center">
<p style="margin:0 0 16px;font-size:16px;line-height:1.7;text-align:left">${nl2br(c.body)}</p>
${url ? `<p style="margin:0 0 18px"><a href="${esc(url)}" style="display:inline-block;background:#ff7a00;color:#fff;text-decoration:none;font-weight:800;font-size:17px;padding:14px 32px;border-radius:12px">${esc(c.linkLabel)}</a></p>` : ""}
${qrSrc ? `<div style="display:inline-block;border:2px solid #f1d9cc;border-radius:16px;padding:10px;background:#fff"><img src="${qrSrc}" width="220" height="220" alt="QR" style="display:block;width:220px;height:220px"></div>
<p style="margin:8px 0 14px;font-size:13px;color:#64708a">${nl2br(c.qrNote)}</p>` : ""}
${url ? `<p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;word-break:break-all">${esc(url)}</p>` : ""}
</td></tr>
<tr><td style="padding:14px 24px;background:#f8fafc;text-align:center;font-size:12px;color:#94a3b8">${nl2br(T.footer)}</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: c.subject, html, text };
}
