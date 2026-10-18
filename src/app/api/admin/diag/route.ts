import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";

/** วัดเวลาตอบกลับระหว่างเซิร์ฟเวอร์ (ภูมิภาคของ Vercel) กับฐานข้อมูล ใช้เลือกภูมิภาคให้ใกล้กัน (แอดมินเท่านั้น) */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = db();
  const ms: number[] = [];
  for (let i = 0; i < 6; i++) {
    const t = performance.now();
    await sb.from("settings").select("key").limit(1);
    ms.push(Math.round(performance.now() - t));
  }
  return NextResponse.json({ vercelRegion: process.env.VERCEL_REGION ?? null, dbMs: ms, minMs: Math.min(...ms) });
}
