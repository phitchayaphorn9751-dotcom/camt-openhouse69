import { authClient } from "@/lib/supabase-server";
import { db } from "@/lib/db";
import { emailKey } from "@/lib/email";
import { getLang } from "@/lib/i18n-server";
import { slotDisplay } from "@/lib/slot";

export type Me = {
  email: string;
  participant: {
    id: string; code: string; name: string; school: string | null; slot: string | null; checkedInAt: string | null;
    surveyDone: boolean; rewardClaimedAt: string | null; interests: string[]; level: string | null; grade: string | null;
  } | null;
} | null;

/** ผู้ใช้ที่ล็อกอิน Google อยู่ + ข้อมูลผู้สมัครที่ตรงกับอีเมลนั้น (ถ้ามี) */
export async function getMe(): Promise<Me> {
  // getClaims ตรวจ JWT ในเครื่อง (ไม่ต้องรอเรียก Supabase ซ้ำ) ส่วน proxy เป็นตัวต่ออายุเซสชันอยู่แล้ว
  const { data } = await (await authClient()).auth.getClaims();
  const raw = data?.claims?.email;
  if (typeof raw !== "string" || !raw) return null;
  const email = raw.toLowerCase();

  const { data: p } = await db()
    .from("participants")
    .select("id, code, name, school, extra, checkins(checked_in_at)")
    .eq("email_key", emailKey(email))
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!p) return { email, participant: null };

  const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
  const lang = await getLang();
  const x = (p.extra ?? {}) as { slot?: string; slotKey?: string; survey?: unknown; reward?: { at?: string }; interests?: string[]; level?: string; grade?: string };
  return {
    email,
    participant: {
      id: p.id, code: p.code, name: p.name, school: p.school, slot: x.slot ? slotDisplay(x.slot, x.slotKey, lang) : null,
      checkedInAt: c?.checked_in_at ?? null, surveyDone: !!x.survey, rewardClaimedAt: x.reward?.at ?? null,
      interests: Array.isArray(x.interests) ? x.interests : [], level: x.level ?? null, grade: x.grade ?? null,
    },
  };
}
