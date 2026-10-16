import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { verifyReward } from "@/lib/code";
import { rewardEligible } from "@/lib/survey";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

type Info = { name: string; code: string; school: string | null };
type Result =
  | ({ status: "ok" | "duplicate"; at: string } & Info)
  | ({ status: "ineligible"; reason: "not_checked_in" | "no_survey" } & Info)
  | { status: "invalid" | "notfound" };

/** แลกของรางวัล: สแกนตั๋วรางวัล (RW:…) หรือกรอกรหัส — ต้องเป็นสตาฟ แลกได้ครั้งเดียวต่อคน */
export async function POST(req: Request) {
  const role = await requireRole("staff");
  if (!role) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  let code: string | null = null;
  if (typeof body.payload === "string") {
    code = verifyReward(body.payload);
    if (!code) return NextResponse.json<Result>({ status: "invalid" });
  } else if (typeof body.code === "string") {
    code = body.code.trim().toUpperCase();
  } else return NextResponse.json({ error: "bad request" }, { status: 400 });

  const sb = db();
  const { data: p } = await sb.from("participants").select("id, code, name, school, extra, checkins(id)").eq("code", code).maybeSingle();
  if (!p) return NextResponse.json<Result>({ status: "notfound" });

  const info: Info = { name: p.name, code: p.code, school: p.school };
  const extra = (p.extra ?? {}) as ParticipantExtra;
  if (extra.reward) return NextResponse.json<Result>({ status: "duplicate", at: extra.reward.at, ...info });

  const survey = await getSurvey();
  const checked = Array.isArray(p.checkins) ? p.checkins.length > 0 : !!p.checkins;
  if (!rewardEligible(survey, checked, !!extra.survey)) {
    return NextResponse.json<Result>({ status: "ineligible", reason: checked ? "no_survey" : "not_checked_in", ...info });
  }

  const at = new Date().toISOString();
  const { data: done, error } = await sb
    .from("participants").update({ extra: { ...extra, reward: { at, by: role } } })
    .eq("id", p.id).is("extra->reward", null).select("id");
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  if (!done || done.length === 0) {
    const { data: again } = await sb.from("participants").select("extra").eq("id", p.id).single();
    return NextResponse.json<Result>({ status: "duplicate", at: (again?.extra as ParticipantExtra)?.reward?.at ?? at, ...info });
  }
  return NextResponse.json<Result>({ status: "ok", at, ...info });
}

/** ประวัติการแลกของรางวัลของวันนี้ (เวลาไทย) */
export async function GET() {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  const since = new Date(`${day}T00:00:00+07:00`).getTime();
  const { data, error } = await db().from("participants").select("name, school, extra").not("extra->reward", "is", null).limit(5000);
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });
  const rows = (data ?? [])
    .map((p) => ({ name: p.name, school: p.school, at: ((p.extra ?? {}) as ParticipantExtra).reward?.at ?? "" }))
    .filter((r) => r.at && new Date(r.at).getTime() >= since)
    .sort((a, b) => b.at.localeCompare(a.at));
  return NextResponse.json({ rows: rows.slice(0, 20), total: rows.length });
}
