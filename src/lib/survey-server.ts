import { db } from "@/lib/db";
import { peopleOf } from "@/lib/people";
import { cached } from "@/lib/memo";
import { DEFAULT_SURVEY, surveySchema, validateAnswers, type Survey } from "@/lib/survey";

/** อ่านแบบประเมินที่ใช้อยู่ (ไม่มี/อ่านไม่ได้ = แบบเริ่มต้นที่ปิดใช้งาน) */
export function getSurvey(): Promise<Survey> {
  return cached("settings:survey", 10_000, async () => {
    const { data } = await db().from("settings").select("value").eq("key", "survey").maybeSingle();
    const parsed = surveySchema.safeParse(data?.value);
    return parsed.success ? parsed.data : DEFAULT_SURVEY;
  });
}

export type ParticipantExtra = {
  survey?: { answers: Record<string, unknown>; at: string; by?: string };
  [k: string]: unknown;
};

/** บันทึกคำตอบแบบประเมินของผู้ใช้ (ระบุด้วยอีเมลที่ล็อกอิน): ต้องเช็คอินแล้ว และส่งได้ครั้งเดียว */
export async function submitSurvey(email: string, rawAnswers: unknown): Promise<{ status: number; body: { ok?: true; error?: string } }> {
  return submitSurveyById((await peopleOf(email)).selectedId, rawAnswers);
}

/** เหมือน submitSurvey แต่ระบุด้วย id ผู้เข้าร่วม (เจ้าหน้าที่ช่วยทำให้ ใส่ by = บทบาทที่กด) */
export async function submitSurveyById(selectedId: string | null, rawAnswers: unknown, by?: string): Promise<{ status: number; body: { ok?: true; error?: string } }> {
  const survey = await getSurvey();
  if (!survey.enabled) return { status: 403, body: { error: "ขณะนี้ยังไม่เปิดแบบประเมิน" } };

  const v = validateAnswers(survey, rawAnswers);
  if (!v.ok) return { status: 400, body: { error: v.error } };

  const sb = db();
  const { data: p } = selectedId
    ? await sb.from("participants").select("id, extra, checkins(id)").eq("id", selectedId).maybeSingle()
    : { data: null };
  if (!p) return { status: 404, body: { error: "ไม่พบข้อมูลการลงทะเบียน" } };

  const checked = Array.isArray(p.checkins) ? p.checkins.length > 0 : !!p.checkins;
  if (!checked) return { status: 403, body: { error: "ต้องเช็คอินที่งานก่อนจึงจะทำแบบประเมินได้" } };

  const extra = (p.extra ?? {}) as ParticipantExtra;
  if (extra.survey) return { status: 409, body: { error: "ทำแบบประเมินไปแล้ว" } };

  // เขียนเฉพาะเมื่อยังไม่เคยมีคำตอบ (กันส่งซ้ำพร้อมกัน)
  const { data: done, error } = await sb
    .from("participants")
    .update({ extra: { ...extra, survey: { answers: v.answers, at: new Date().toISOString(), ...(by ? { by } : {}) } } })
    .eq("id", p.id)
    .is("extra->survey", null)
    .select("id");
  if (error) return { status: 500, body: { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" } };
  if (!done || done.length === 0) return { status: 409, body: { error: "ทำแบบประเมินไปแล้ว" } };
  return { status: 200, body: { ok: true } };
}
