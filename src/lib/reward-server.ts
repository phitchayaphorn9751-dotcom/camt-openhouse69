import { db } from "@/lib/db";
import { peopleOf } from "@/lib/people";
import { rewardEligible } from "@/lib/survey";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

type Extra = ParticipantExtra & { reward?: { at: string } };
type Out = { status: number; body: { ok?: true; claimedAt?: string; error?: string } };

/** บันทึกว่าผู้ใช้รับของที่ระลึกแล้ว (ระบุด้วยอีเมลที่ล็อกอิน): ต้องเช็คอิน+ประเมินแล้ว และรับได้ครั้งเดียว */
export async function claimReward(email: string): Promise<Out> {
  const sb = db();
  const { selectedId } = await peopleOf(email);
  const { data: p } = selectedId
    ? await sb.from("participants").select("id, extra, checkins(id)").eq("id", selectedId).maybeSingle()
    : { data: null };
  if (!p) return { status: 404, body: { error: "ไม่พบข้อมูลการลงทะเบียน" } };

  const extra = (p.extra ?? {}) as Extra;
  if (extra.reward) return { status: 409, body: { error: "รับของที่ระลึกไปแล้ว", claimedAt: extra.reward.at } };

  const checked = Array.isArray(p.checkins) ? p.checkins.length > 0 : !!p.checkins;
  const survey = await getSurvey();
  if (!rewardEligible(survey, checked, !!extra.survey)) return { status: 403, body: { error: "ยังไม่ถึงขั้นตอนรับของที่ระลึก" } };

  // เขียนเฉพาะเมื่อยังไม่เคยรับ (กันกดซ้ำพร้อมกัน)
  const at = new Date().toISOString();
  const { data: done, error } = await sb
    .from("participants")
    .update({ extra: { ...extra, reward: { at } } })
    .eq("id", p.id)
    .is("extra->reward", null)
    .select("id");
  if (error) return { status: 500, body: { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" } };
  if (!done || done.length === 0) return { status: 409, body: { error: "รับของที่ระลึกไปแล้ว" } };
  return { status: 200, body: { ok: true, claimedAt: at } };
}

/** แอดมินยกเลิกสถานะรับของ (กรณีกดผิด) */
export async function unclaimReward(participantId: string): Promise<boolean> {
  const sb = db();
  const { data: p } = await sb.from("participants").select("extra").eq("id", participantId).maybeSingle();
  if (!p) return false;
  const extra = { ...((p.extra ?? {}) as Extra) };
  delete extra.reward;
  const { error } = await sb.from("participants").update({ extra }).eq("id", participantId);
  return !error;
}
