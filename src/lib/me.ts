import { authClient } from "@/lib/supabase-server";
import { db } from "@/lib/db";
import { emailKey } from "@/lib/email";

export type Me = {
  email: string;
  participant: {
    code: string; name: string; school: string | null; checkedInAt: string | null;
  } | null;
} | null;

/** ผู้ใช้ที่ล็อกอิน Google อยู่ + ข้อมูลผู้สมัครที่ตรงกับอีเมลนั้น (ถ้ามี) */
export async function getMe(): Promise<Me> {
  const { data: { user } } = await (await authClient()).auth.getUser();
  if (!user?.email) return null;
  const email = user.email.toLowerCase();

  const { data: p } = await db()
    .from("participants")
    .select("code, name, school, checkins(checked_in_at)")
    .eq("email_key", emailKey(email))
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!p) return { email, participant: null };

  const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
  return { email, participant: { code: p.code, name: p.name, school: p.school, checkedInAt: c?.checked_in_at ?? null } };
}
