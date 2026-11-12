import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";

export const dynamic = "force-dynamic";

/** รายการคิวทุกวันพร้อมข้อมูลผู้เข้าร่วม สำหรับหน้ารายงาน (สรุปผลฝั่งไคลเอนต์) — เฉพาะแอดมิน */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await fetchAll(() => db().from("queue_tickets")
    .select("event_date, branch, num, status, desk_key, point, created_at, requested_at, called_at, started_at, finished_at, repeat_count, participants(code, name, school, extra)")
    .order("event_date").order("branch").order("num"));
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });
  type P = { code: string; name: string; school: string | null; extra: { level?: string; grade?: string } | null };
  const tickets = (data ?? []).map(({ participants, ...t }) => {
    const p = (Array.isArray(participants) ? participants[0] : participants) as P | null;
    return { ...t, participant: p ? { code: p.code, name: p.name, school: p.school, level: p.extra?.level ?? null, grade: p.extra?.grade ?? null } : null };
  });
  return NextResponse.json({ tickets }, { headers: { "Cache-Control": "no-store" } });
}
