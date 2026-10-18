import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDashboardStats } from "@/lib/stats";

/** ตัวเลข Dashboard แบบสด (สตาฟและแอดมิน) หน้า Dashboard เรียกซ้ำทุกไม่กี่วินาที */
export async function GET() {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await getDashboardStats(), { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "query failed" }, { status: 500 });
  }
}
