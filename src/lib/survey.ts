import { z } from "zod";

/** แบบประเมินของงาน: แอดมินสร้างเอง เก็บใน settings (key "survey") ส่วนคำตอบเก็บใน participants.extra.survey */
export const QUESTION_TYPES = ["rating", "single", "multi", "text"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export const TYPE_LABEL: Record<QuestionType, string> = {
  rating: "ให้คะแนน (ดาว 1–5)",
  single: "ตัวเลือก (เลือกได้ข้อเดียว)",
  multi: "กล่องกาเครื่องหมาย (เลือกได้หลายข้อ)",
  text: "ข้อความ (ย่อหน้า)",
};

export const questionSchema = z.object({
  id: z.string().trim().min(1).max(40),
  type: z.enum(QUESTION_TYPES),
  label: z.string().trim().min(1).max(300),
  required: z.boolean().default(true),
  options: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  /** หัวข้อส่วน (ไม่บังคับ) — ข้อที่ต่อกันและหัวข้อเดียวกันจะแสดงรวมเป็นกลุ่ม */
  section: z.string().trim().max(80).optional(),
  /** หัวข้อย่อยในส่วนเดียวกัน (แสดงเป็นแถบคั่นในการ์ดข้อให้ดาว) */
  group: z.string().trim().max(80).optional(),
});
/** ตัวเลือกที่ขึ้นต้นด้วย "## " คือหัวข้อคั่นกลุ่ม ไม่ใช่ตัวเลือกที่เลือกได้ */
export const isHead = (o: string) => o.startsWith("## ");
export const surveySchema = z.object({
  enabled: z.boolean().default(false),
  title: z.string().trim().max(120).default("แบบประเมินความพึงพอใจ"),
  description: z.string().trim().max(500).default(""),
  questions: z.array(questionSchema).max(40).default([]),
});
export type Question = z.infer<typeof questionSchema>;
export type Survey = z.infer<typeof surveySchema>;

/** แบบประเมินเริ่มต้น (ปิดใช้งานอยู่จนกว่าแอดมินจะเปิด) */
export const DEFAULT_SURVEY: Survey = {
  enabled: false,
  title: "แบบประเมินความพึงพอใจ",
  description: "ขอบคุณที่มาร่วมงาน CAMT Nextopia กรุณาตอบแบบประเมินเพื่อรับตั๋วแลกของรางวัล",
  questions: [
    { id: "q_overall", type: "rating", label: "ความพึงพอใจโดยรวมต่องาน", required: true },
    { id: "q_like", type: "multi", label: "กิจกรรมที่ชอบมากที่สุด", required: false, options: ["ชมนิทรรศการ", "ลองเล่นเกม/เทคโนโลยี", "พูดคุยกับรุ่นพี่และอาจารย์", "กิจกรรมบนเวที"] },
    { id: "q_interest", type: "single", label: "สนใจเข้าศึกษาต่อที่ CAMT หรือไม่", required: true, options: ["สนใจมาก", "สนใจ", "ยังไม่แน่ใจ", "ไม่สนใจ"] },
    { id: "q_comment", type: "text", label: "ข้อเสนอแนะเพิ่มเติม", required: false },
  ],
};

export type Answers = Record<string, string | number | string[]>;

/** ตรวจคำตอบของผู้ประเมินกับแบบประเมินที่ใช้อยู่ (ฝั่งเซิร์ฟเวอร์) */
export function validateAnswers(s: Survey, raw: unknown): { ok: true; answers: Answers } | { ok: false; error: string } {
  const input = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const answers: Answers = {};
  for (const q of s.questions) {
    const v = input[q.id];
    const empty = v == null || v === "" || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (q.required) return { ok: false, error: `กรุณาตอบข้อ “${q.label}”` };
      continue;
    }
    if (q.type === "rating") {
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1 || n > 5) return { ok: false, error: "คะแนนไม่ถูกต้อง" };
      answers[q.id] = n;
    } else if (q.type === "single") {
      if (typeof v !== "string" || !(q.options ?? []).includes(v) || isHead(v)) return { ok: false, error: "ตัวเลือกไม่ถูกต้อง" };
      answers[q.id] = v;
    } else if (q.type === "multi") {
      if (!Array.isArray(v) || v.some((x) => typeof x !== "string" || !(q.options ?? []).includes(x) || isHead(x))) return { ok: false, error: "ตัวเลือกไม่ถูกต้อง" };
      answers[q.id] = [...new Set(v as string[])];
    } else {
      if (typeof v !== "string") return { ok: false, error: "ข้อความไม่ถูกต้อง" };
      answers[q.id] = v.trim().slice(0, 1000);
    }
  }
  return { ok: true, answers };
}

/** มีสิทธิ์รับตั๋วแลกของรางวัลเมื่อ: เช็คอินแล้ว และ (ไม่ได้เปิดแบบประเมิน หรือทำแบบประเมินแล้ว) */
export function rewardEligible(s: Survey, checkedIn: boolean, surveyDone: boolean): boolean {
  return checkedIn && (!s.enabled || surveyDone);
}
