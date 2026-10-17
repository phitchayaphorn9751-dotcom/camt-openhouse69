import { z } from "zod";
import { emailKey } from "@/lib/email";
import { slotKey } from "@/lib/slot";

const opt = (max: number) => z.string().trim().max(max).optional().default("");

/** ข้อมูลที่แอดมินแก้ไข/เพิ่มได้ (ช่องว่าง = ลบค่านั้นออก) */
export const adminParticipantSchema = z.object({
  name: z.string().trim().min(2, "กรุณากรอกชื่อ-นามสกุล").max(120),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("อีเมลไม่ถูกต้อง").max(160)]).optional().default(""),
  phone: opt(30),
  school: opt(160),
  province: opt(60),
  level: opt(40),
  grade: opt(20),
  slot: opt(120),
});
export type AdminParticipant = z.infer<typeof adminParticipantSchema>;

/** ค่าที่เขียนลงคอลัมน์ participants + extra ใหม่ (รวมกับ extra เดิม เพื่อไม่ทำข้อมูลประเมิน/รับของหาย) */
export function toRow(d: AdminParticipant, oldExtra: Record<string, unknown> = {}) {
  const extra: Record<string, unknown> = { ...oldExtra };
  const setOrDrop = (k: string, v: string) => { if (v) extra[k] = v; else delete extra[k]; };
  setOrDrop("province", d.province);
  setOrDrop("level", d.level);
  setOrDrop("grade", d.grade);
  setOrDrop("slot", d.slot);
  const sk = d.slot ? slotKey(d.slot) : null;
  if (sk) extra.slotKey = sk; else delete extra.slotKey;
  return {
    name: d.name,
    email: d.email || null,
    email_key: d.email ? emailKey(d.email) : null,
    phone: d.phone ? d.phone.replace(/[\s-]/g, "") : null,
    school: d.school || null,
    extra,
  };
}
