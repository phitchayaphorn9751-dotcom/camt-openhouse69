import { authClient } from "@/lib/supabase-server";
import { db } from "@/lib/db";
import { emailKey } from "@/lib/email";
import { slotDisplay } from "@/lib/slot";

export type Me = {
  email: string;
  participant: {
    id: string; code: string; name: string; school: string | null; slot: string | null; checkedInAt: string | null;
    surveyDone: boolean; rewardAt: string | null;
  } | null;
} | null;

/** ผู้ใช้ที่ล็อกอิน Google อยู่ + ข้อมูลผู้สมัครที่ตรงกับอีเมลนั้น (ถ้ามี) */
export async function getMe(): Promise<Me> {
  const { data: { user } } = await (await authClient()).auth.getUser();
  if (!user?.email) return null;
  const email = user.email.toLowerCase();

  const { data: p } = await db()
    .from("participants")
    .select("id, code, name, school, extra, checkins(checked_in_at)")
    .eq("email_key", emailKey(email))
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!p) return { email, participant: null };

  const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
  const x = (p.extra ?? {}) as { slot?: string; slotKey?: string; survey?: unknown; reward?: { at: string } };
  return {
    email,
    participant: {
      id: p.id, code: p.code, name: p.name, school: p.school, slot: x.slot ? slotDisplay(x.slot, x.slotKey) : null,
      checkedInAt: c?.checked_in_at ?? null, surveyDone: !!x.survey, rewardAt: x.reward?.at ?? null,
    },
  };
}
