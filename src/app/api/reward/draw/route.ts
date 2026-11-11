import { NextResponse } from "next/server";
import { drawReward } from "@/lib/reward-server";
import { authClient } from "@/lib/supabase-server";

/** ผู้ใช้กด "สุ่มรางวัล" บนตั๋วของตัวเอง (ต้องล็อกอิน Google) */
export async function POST() {
  const { data: { user } } = await (await authClient()).auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const r = await drawReward(user.email);
  return NextResponse.json(r.body, { status: r.status });
}
