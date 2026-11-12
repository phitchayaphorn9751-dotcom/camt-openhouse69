import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { requireRole } from "@/lib/auth";
import { getSurvey, type ParticipantExtra } from "@/lib/survey-server";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** ส่งออกผลการประเมินเป็น CSV (เฉพาะแอดมิน) */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const survey = await getSurvey();
  const { data, error } = await fetchAll(() => db().from("participants").select("code, name, school, extra").not("extra->survey", "is", null).order("id"));
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

  const head = ["รหัส", "ชื่อ-นามสกุล", "โรงเรียน", "ตอบเมื่อ", ...survey.questions.map((q) => q.label)];
  const lines = [head.map(esc).join(",")];
  for (const p of data ?? []) {
    const x = (p.extra ?? {}) as ParticipantExtra;
    const a = (x.survey?.answers ?? {}) as Record<string, unknown>;
    lines.push([
      p.code, p.name, p.school, x.survey?.at,
      ...survey.questions.map((q) => (Array.isArray(a[q.id]) ? (a[q.id] as string[]).join("; ") : a[q.id] ?? "")),
    ].map(esc).join(","));
  }
  return new Response("﻿" + lines.join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="nextopia-survey.csv"` },
  });
}
