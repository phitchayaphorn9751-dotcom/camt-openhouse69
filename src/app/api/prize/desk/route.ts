import { NextResponse } from "next/server";
import { requireAny } from "@/lib/auth";
import { db } from "@/lib/db";
import { claimRewardById, drawRewardById } from "@/lib/reward-server";
import { getSurvey, submitSurveyById } from "@/lib/survey-server";
import { prizesEnabled } from "@/lib/prizes";

export const dynamic = "force-dynamic";
const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });

type X = { survey?: unknown; prize?: { label: string }; reward?: { at: string } };

/**
 * ช่วยรับรางวัลแทนผู้เข้าร่วมที่ล็อกอิน Google ไม่ได้ (เฉพาะแอดมินและฝ่ายของรางวัล)
 * GET ?q=ชื่อ/อีเมล/รหัส → รายชื่อ + สถานะ (เช็คอิน/ประเมิน/สุ่ม/ส่งมอบ) · GET ?survey=1 → แบบประเมิน
 */
export async function GET(req: Request) {
  if (!(await requireAny("prize"))) return unauthorized();
  const sp = new URL(req.url).searchParams;
  if (sp.get("survey") === "1") return NextResponse.json({ survey: await getSurvey(), prizesOn: await prizesEnabled() });
  const q = (sp.get("q") ?? "").trim().replace(/[,()%*]/g, " ");
  if (q.length < 2) return NextResponse.json({ rows: [] });
  const { data, error } = await db()
    .from("participants")
    .select("id, code, name, school, email, extra, checkins(checked_in_at)")
    .or(`name.ilike.%${q}%,email.ilike.%${q}%,code.ilike.%${q}%`)
    .order("name")
    .limit(15);
  if (error) return NextResponse.json({ error: "ค้นหาไม่สำเร็จ" }, { status: 500 });
  const rows = (data ?? []).map((r) => {
    const x = (r.extra ?? {}) as X;
    const c = Array.isArray(r.checkins) ? r.checkins : r.checkins ? [r.checkins] : [];
    return { id: r.id as string, code: r.code as string, name: r.name as string, school: r.school as string | null, email: r.email as string | null, checkedIn: c.length > 0, surveyDone: !!x.survey, prize: x.prize?.label ?? null, redeemedAt: x.reward?.at ?? null };
  });
  return NextResponse.json({ rows });
}

/** POST {id, action: "survey" | "draw" | "claim", answers?} — ใช้กฎและการตัดสต็อกชุดเดียวกับที่ผู้เข้าร่วมกดเอง */
export async function POST(req: Request) {
  const role = await requireAny("prize");
  if (!role) return unauthorized();
  const b = await req.json().catch(() => null);
  if (!b || typeof b.id !== "string" || !/^[0-9a-f-]{36}$/i.test(b.id)) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const by = `desk:${role}`;
  const r = b.action === "survey" ? await submitSurveyById(b.id, b.answers, by)
    : b.action === "draw" ? await drawRewardById(b.id, by)
    : b.action === "claim" ? await claimRewardById(b.id, by)
    : null;
  if (!r) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  return NextResponse.json(r.body, { status: r.status });
}
