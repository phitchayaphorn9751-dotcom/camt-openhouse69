import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { emailKey } from "@/lib/email";

export const WHO_COOKIE = "oh_who";

/**
 * คนทั้งหมดที่ใช้อีเมลนี้ (อีเมลเดียวอาจมีหลายคน เช่น ผู้ปกครองสมัครให้ลูก) เรียงตามเวลาสร้าง
 * และคนที่กำลังดูอยู่: ตามคุกกี้ oh_who ถ้าเป็นคนในอีเมลนี้ ไม่งั้นเป็นคนแรก
 */
export async function peopleOf(email: string): Promise<{ people: { id: string; name: string }[]; selectedId: string | null }> {
  const { data } = await db().from("participants").select("id, name").eq("email_key", emailKey(email)).order("created_at", { ascending: true }).order("id", { ascending: true });
  const people = (data ?? []) as { id: string; name: string }[];
  if (!people.length) return { people, selectedId: null };
  const want = (await cookies()).get(WHO_COOKIE)?.value;
  const selectedId = people.find((p) => p.id === want)?.id ?? people[0].id;
  return { people, selectedId };
}
