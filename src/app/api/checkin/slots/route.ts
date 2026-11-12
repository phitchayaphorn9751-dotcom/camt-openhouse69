import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { checkinRoster } from "@/lib/slot-roster";

export const dynamic = "force-dynamic";

/**
 * จำนวนคนเช็คอินต่อวันต่อช่วง เช้า/บ่าย (นับจากเวลาเช็คอินจริง) สำหรับหน้าเช็คอิน (เฉพาะสตาฟ/แอดมิน) ?slot=
 * "day:YYYY-MM-DD" (ทั้งวัน) · "YYYY-MM-DD|เช้า" / "YYYY-MM-DD|บ่าย" · ว่าง = ทั้งหมด
 */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await checkinRoster(new URL(req.url).searchParams.get("slot") ?? "", (() => { const g = new URL(req.url).searchParams.get("scope") ?? ""; return /^[0-9a-f-]{36}$/i.test(g) ? g : ""; })()), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "query failed" }, { status: 500 });
  }
}
