import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { STATUS_TEXT, ticketCode, type QStatus } from "@/lib/queue";

const esc = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+@-]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; // กัน CSV injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const time = (iso: string | null) => iso ? new Intl.DateTimeFormat("th-TH-u-ca-gregory", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(iso)) : "";
const mins = (a: string | null, b: string | null) => a && b ? ((Date.parse(b) - Date.parse(a)) / 60000).toFixed(2) : "";

/** ส่งออกรายการคิวทั้งหมดพร้อมเวลา (ทุกวัน) เป็น CSV — เฉพาะแอดมิน */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await fetchAll(() => db().from("queue_tickets")
    .select("event_date, branch, num, status, desk_key, point, created_at, requested_at, called_at, started_at, finished_at, repeat_count, participants(code, name, school, extra)")
    .order("event_date").order("branch").order("num"));
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

  const head = ["วันที่", "เลขคิว", "รหัสผู้เข้าร่วม", "ชื่อ", "โรงเรียน", "ระดับชั้น", "ชั้น/ปี", "สาขา", "โต๊ะ", "จุดเรียกคิว", "สถานะ", "รับคิว", "ขอเรียก", "เรียกแล้ว", "เริ่มปรึกษา", "เสร็จ", "เวลาปรึกษา (นาที)", "เรียกซ้ำ (ครั้ง)"];
  const lines = [head.join(",")];
  for (const t of data ?? []) {
    const p = (Array.isArray(t.participants) ? t.participants[0] : t.participants) as { code: string; name: string; school: string | null; extra: { level?: string; grade?: string } | null } | null;
    lines.push([
      t.event_date, ticketCode(t.branch, t.num), p?.code, p?.name, p?.school, p?.extra?.level, p?.extra?.grade, t.branch,
      t.desk_key, t.point, STATUS_TEXT[t.status as QStatus], time(t.created_at), time(t.requested_at), time(t.called_at), time(t.started_at),
      t.status === "done" ? time(t.finished_at) : "", t.status === "done" ? mins(t.started_at, t.finished_at) : "", t.repeat_count,
    ].map(esc).join(","));
  }
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="nextopia-queue.csv"` },
  });
}
