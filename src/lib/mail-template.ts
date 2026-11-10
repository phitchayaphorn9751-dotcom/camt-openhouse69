import { db } from "@/lib/db";
import { mergeTemplate, type MailTemplate } from "@/lib/mail";

/**
 * อ่านข้อความอีเมลที่แอดมินแก้ไว้ (settings key "mail_template") รวมกับค่าเริ่มต้น
 * ถ้าระบุกลุ่มและกลุ่มนั้นมีข้อความของตัวเอง ("mail_template:<groupId>") จะใช้ของกลุ่ม ไม่มีก็ใช้ข้อความกลาง
 */
export async function getMailTemplate(groupId?: string): Promise<MailTemplate> {
  const sb = db();
  if (groupId) {
    const { data: g } = await sb.from("settings").select("value").eq("key", `mail_template:${groupId}`).maybeSingle();
    if (g?.value) return mergeTemplate(g.value);
  }
  const { data } = await sb.from("settings").select("value").eq("key", "mail_template").maybeSingle();
  return mergeTemplate(data?.value);
}

/** มีข้อความเฉพาะกลุ่มหรือไม่ */
export async function hasGroupTemplate(groupId: string): Promise<boolean> {
  const { data } = await db().from("settings").select("key").eq("key", `mail_template:${groupId}`).maybeSingle();
  return !!data;
}
