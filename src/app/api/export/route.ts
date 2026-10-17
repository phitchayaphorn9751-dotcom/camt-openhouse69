import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** ส่งออกรายชื่อผู้ลงทะเบียนเป็น CSV (เปิดใน Excel ได้ ภาษาไทยไม่เพี้ยน) — เฉพาะแอดมิน */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await db()
    .from("participants")
    .select("code, name, email, phone, school, source, extra, created_at, checkins(checked_in_at, method, station)")
    .order("created_at", { ascending: true })
    .limit(20000);
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

  const head = ["รหัส", "ชื่อ-นามสกุล", "อีเมล", "เบอร์โทร", "จังหวัด", "โรงเรียน", "ระดับชั้น", "ชั้น/ปี", "รอบเวลาเยี่ยมชม", "ที่มา", "ลงทะเบียนเมื่อ", "เช็คอินเมื่อ", "วิธีเช็คอิน", "จุดเช็คอิน", "ทำแบบประเมินแล้ว", "รับของที่ระลึกเมื่อ"];
  const lines = [head.join(",")];
  for (const p of data ?? []) {
    const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
    const x = (p.extra ?? {}) as { level?: string; grade?: string; province?: string; slot?: string; survey?: unknown; reward?: { at?: string } };
    lines.push([
      p.code, p.name, p.email, p.phone, x.province, p.school, x.level, x.grade, x.slot,
      p.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า", p.created_at, c?.checked_in_at, c?.method, c?.station,
      x.survey ? "ใช่" : "", x.reward?.at ?? "",
    ].map(esc).join(","));
  }
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="nextopia-participants.csv"`,
    },
  });
}
