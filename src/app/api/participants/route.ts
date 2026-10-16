import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";

/** ค้นหาผู้สมัคร (ชื่อ/เบอร์/อีเมล/รหัส) พร้อมสถานะเช็คอิน */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().replace(/[,()%*]/g, " ");
  const filter = url.searchParams.get("filter") ?? "all"; // all | form | walkin | in | out
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 30), 1000);

  let query = db()
    .from("participants")
    .select("id, code, name, email, phone, school, source, created_at, checkins(checked_in_at, method)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (q) {
    query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,code.ilike.%${q}%`);
  }
  if (filter === "form" || filter === "walkin") query = query.eq("source", filter);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

  let rows = (data ?? []).map((r) => {
    const c = Array.isArray(r.checkins) ? r.checkins[0] : r.checkins;
    const rest: Record<string, unknown> = { ...r };
    delete rest.checkins;
    return { ...rest, checkedInAt: c?.checked_in_at ?? null };
  });
  if (filter === "in") rows = rows.filter((r) => r.checkedInAt);
  if (filter === "out") rows = rows.filter((r) => !r.checkedInAt);
  return NextResponse.json({ rows });
}
