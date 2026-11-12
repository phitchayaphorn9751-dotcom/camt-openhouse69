import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { slotRoster } from "@/lib/slot-roster";

export const dynamic = "force-dynamic";

/**
 * สรุปรอบเวลาเยี่ยมชมสำหรับหน้าเช็คอิน (เฉพาะสตาฟ/แอดมิน) ?slot=
 * "day:YYYY-MM-DD" (ทั้งวัน) · "YYYY-MM-DD HH:mm" (รอบ) · "YYYY-MM-DD" (มีแต่วัน) · "none" (ไม่ระบุรอบ) · ว่าง = ทั้งหมด
 */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await slotRoster(new URL(req.url).searchParams.get("slot") ?? ""), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "query failed" }, { status: 500 });
  }
}
