import { db } from "@/lib/db";
import { peopleOf } from "@/lib/people";
import { getSoldOutMessage, prizesEnabled, releasePrize, reservePrize } from "@/lib/prizes";
import { rewardEligible } from "@/lib/survey";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

type DrawnPrize = { id: string; label: string; at: string; by?: string };
type Extra = ParticipantExtra & { reward?: { at: string; by?: string }; prize?: DrawnPrize };
type Out = { status: number; body: { ok?: true; claimedAt?: string; error?: string } };

/** บันทึกว่าผู้ใช้รับของที่ระลึกแล้ว (ระบุด้วยอีเมลที่ล็อกอิน): ต้องเช็คอิน+ประเมินแล้ว และรับได้ครั้งเดียว */
export async function claimReward(email: string): Promise<Out> {
  return claimRewardById((await peopleOf(email)).selectedId);
}

/** เหมือน claimReward แต่ระบุด้วย id ผู้เข้าร่วม (เจ้าหน้าที่ช่วยทำให้ ใส่ by = บทบาทที่กด) */
export async function claimRewardById(selectedId: string | null, by?: string): Promise<Out> {
  const sb = db();
  const { data: p } = selectedId
    ? await sb.from("participants").select("id, extra, checkins(id)").eq("id", selectedId).maybeSingle()
    : { data: null };
  if (!p) return { status: 404, body: { error: "ไม่พบข้อมูลการลงทะเบียน" } };

  const extra = (p.extra ?? {}) as Extra;
  if (extra.reward) return { status: 409, body: { error: "รับของที่ระลึกไปแล้ว", claimedAt: extra.reward.at } };

  const checked = Array.isArray(p.checkins) ? p.checkins.length > 0 : !!p.checkins;
  const survey = await getSurvey();
  if (!rewardEligible(survey, checked, !!extra.survey)) return { status: 403, body: { error: "ยังไม่ถึงขั้นตอนรับของที่ระลึก" } };
  // เปิดระบบสุ่มรางวัลอยู่: ต้องสุ่มได้รางวัลก่อน เจ้าหน้าที่จึงกดยืนยันส่งมอบ (ฉีกตั๋ว) ได้
  if (!extra.prize && (await prizesEnabled())) return { status: 403, body: { error: "ต้องกดสุ่มรางวัลก่อน" } };

  // เขียนเฉพาะเมื่อยังไม่เคยรับ (กันกดซ้ำพร้อมกัน)
  const at = new Date().toISOString();
  const { data: done, error } = await sb
    .from("participants")
    .update({ extra: { ...extra, reward: { at, ...(by ? { by } : {}) } } })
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

type DrawOut = { status: number; body: { ok?: true; prize?: { label: string }; error?: string; soldOut?: string } };

/** ผู้ใช้กด "สุ่มรางวัล" บนตั๋วของตัวเอง: ต้องเช็คอิน (+ทำแบบประเมินถ้าเปิดอยู่) สุ่มได้ครั้งเดียว ได้ของจากรายการที่แอดมินใส่ไว้ตามน้ำหนักโอกาส */
export async function drawReward(email: string): Promise<DrawOut> {
  return drawRewardById((await peopleOf(email)).selectedId);
}

/** เหมือน drawReward แต่ระบุด้วย id ผู้เข้าร่วม (เจ้าหน้าที่ช่วยทำให้ ใส่ by = บทบาทที่กด) */
export async function drawRewardById(selectedId: string | null, by?: string): Promise<DrawOut> {
  const sb = db();
  const { data: p } = selectedId ? await sb.from("participants").select("id, extra, checkins(id)").eq("id", selectedId).maybeSingle() : { data: null };
  if (!p) return { status: 404, body: { error: "ไม่พบข้อมูลการลงทะเบียน" } };
  const extra = (p.extra ?? {}) as Extra;
  if (extra.prize) return { status: 200, body: { ok: true, prize: { label: extra.prize.label } } }; // สุ่มไปแล้ว คืนผลเดิม (กดซ้ำ/เปิดสองแท็บไม่ได้ของใหม่)
  const checked = Array.isArray(p.checkins) ? p.checkins.length > 0 : !!p.checkins;
  const survey = await getSurvey();
  if (!rewardEligible(survey, checked, !!extra.survey)) return { status: 403, body: { error: "ยังไม่ถึงขั้นตอนสุ่มรางวัล (ต้องเช็คอินและทำแบบประเมินก่อน)" } };
  if (!(await prizesEnabled())) return { status: 404, body: { error: "ยังไม่เปิดสุ่มรางวัล" } };

  const prize = await reservePrize();
  if (!prize) return { status: 409, body: { error: "ของรางวัลหมดแล้ว", soldOut: await getSoldOutMessage() } };
  const drawn: DrawnPrize = { id: prize.id, label: prize.label, at: new Date().toISOString(), ...(by ? { by } : {}) };
  // เขียนเฉพาะเมื่อยังไม่เคยสุ่ม (กันกดซ้ำพร้อมกัน) ถ้าไม่สำเร็จคืนรางวัลที่จองไว้
  const { data: done, error } = await sb.from("participants").update({ extra: { ...extra, prize: drawn } }).eq("id", p.id).is("extra->prize", null).select("id");
  if (error || !done || done.length === 0) {
    await releasePrize(prize.id);
    const { data: again } = await sb.from("participants").select("extra").eq("id", p.id).maybeSingle();
    const ex = ((again?.extra ?? {}) as Extra).prize;
    return ex ? { status: 200, body: { ok: true, prize: { label: ex.label } } } : { status: 500, body: { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" } };
  }
  return { status: 200, body: { ok: true, prize: { label: drawn.label } } };
}

/** แอดมินยกเลิกรางวัลของคนนี้ (คืนของเข้ารายการ สุ่มใหม่ได้) */
export async function voidPrize(participantId: string): Promise<boolean> {
  const sb = db();
  const { data: p } = await sb.from("participants").select("extra").eq("id", participantId).maybeSingle();
  if (!p) return false;
  const extra = { ...((p.extra ?? {}) as Extra) };
  const had = extra.prize;
  delete extra.prize; delete extra.reward;
  const { error } = await sb.from("participants").update({ extra }).eq("id", participantId);
  if (!error && had) await releasePrize(had.id);
  return !error;
}
