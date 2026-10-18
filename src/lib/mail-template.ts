import { db } from "@/lib/db";
import { mergeTemplate, type MailTemplate } from "@/lib/mail";

/** อ่านข้อความอีเมลที่แอดมินแก้ไว้ (settings key "mail_template") รวมกับค่าเริ่มต้น */
export async function getMailTemplate(): Promise<MailTemplate> {
  const { data } = await db().from("settings").select("value").eq("key", "mail_template").maybeSingle();
  return mergeTemplate(data?.value);
}
