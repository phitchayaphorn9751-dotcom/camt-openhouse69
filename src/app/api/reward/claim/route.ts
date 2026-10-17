import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { claimReward, unclaimReward } from "@/lib/reward-server";
import { authClient } from "@/lib/supabase-server";

/** ผู้ใช้กด "รับของที่ระลึก" บนตั๋วของตัวเอง (เจ้าหน้าที่เป็นผู้กดให้): ต้องล็อกอิน Google และรับได้ครั้งเดียว */
export async function POST() {
  const { data: { user } } = await (await authClient()).auth.getUser();
  if (!user?.email) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  const r = await claimReward(user.email);
  return NextResponse.json(r.body, { status: r.status });
}

/** แอดมินยกเลิกสถานะรับของ */
export async function DELETE(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.participantId !== "string") return NextResponse.json({ error: "bad request" }, { status: 400 });
  const ok = await unclaimReward(body.participantId);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "ยกเลิกไม่สำเร็จ" }, { status: 500 });
}
