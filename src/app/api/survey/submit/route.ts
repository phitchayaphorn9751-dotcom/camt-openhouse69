import { NextResponse } from "next/server";
import { authClient } from "@/lib/supabase-server";
import { submitSurvey } from "@/lib/survey-server";

/** ผู้ใช้ส่งแบบประเมินของตัวเอง: ต้องล็อกอิน Google, เช็คอินแล้ว และส่งได้ครั้งเดียว */
export async function POST(req: Request) {
  const { data: { user } } = await (await authClient()).auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const r = await submitSurvey(user.email, body?.answers);
  return NextResponse.json(r.body, { status: r.status });
}
