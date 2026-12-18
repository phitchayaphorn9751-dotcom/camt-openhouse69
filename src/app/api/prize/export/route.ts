import { NextResponse } from "next/server";
import { requireAny } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { listPrizes } from "@/lib/prizes";

export const dynamic = "force-dynamic";

type X = { prize?: { id: string; label: string; at: string; by?: string }; reward?: { at: string; by?: string } };
const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const bkkDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(iso));
const bkkTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(iso));
const who = (by?: string) => (!by ? "ผู้เข้าร่วมกดเอง" : by.startsWith("desk:") ? `เจ้าหน้าที่ (${by.slice(5)})` : by);

/**
 * ส่งออกรายชื่อผู้ได้รับรางวัลเป็น CSV (ฝ่ายของรางวัลและแอดมิน)
 * ?day=YYYY-MM-DD เฉพาะผู้ที่สุ่มได้ในวันนั้น (เวลาไทย) · ไม่ระบุ/all = ทุกวัน เรียงตามวันและเวลาที่สุ่ม
 */
export async function GET(req: Request) {
  if (!(await requireAny("prize"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const day = new URL(req.url).searchParams.get("day") ?? "all";
  if (day !== "all" && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return NextResponse.json({ error: "bad day" }, { status: 400 });

  const [prizes, { data, error }] = await Promise.all([
    listPrizes(),
    fetchAll(() => db().from("participants").select("id, code, name, school, extra").not("extra->prize", "is", null).order("id")),
  ]);
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });
  const labelOf = new Map(prizes.map((p) => [p.id, p.label]));

  const rows = ((data ?? []) as unknown as { id: string; code: string; name: string; school: string | null; extra: X }[])
    .map((r) => ({ ...r, p: r.extra.prize!, rw: r.extra.reward ?? null }))
    .filter((r) => day === "all" || bkkDay(r.p.at) === day)
    .sort((a, b) => a.p.at.localeCompare(b.p.at));

  const head = ["วันที่สุ่ม", "เวลาสุ่ม", "รหัส", "ชื่อ-นามสกุล", "โรงเรียน", "ของรางวัล", "สถานะ", "ส่งมอบเมื่อ", "ผู้ทำรายการสุ่ม", "ผู้ทำรายการส่งมอบ"];
  const lines = [head.join(",")];
  for (const r of rows) {
    lines.push([
      bkkDay(r.p.at), bkkTime(r.p.at), r.code, r.name, r.school, labelOf.get(r.p.id) ?? r.p.label,
      r.rw ? "ส่งมอบแล้ว" : "ยังไม่ส่งมอบ", r.rw ? `${bkkDay(r.rw.at)} ${bkkTime(r.rw.at)}` : "", who(r.p.by), r.rw ? who(r.rw.by) : "",
    ].map(esc).join(","));
  }
  const fname = day === "all" ? "nextopia-prize-winners-all.csv" : `nextopia-prize-winners-${day}.csv`;
  return new Response("\ufeff" + lines.join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="prize-winners.csv"; filename*=UTF-8''${encodeURIComponent(fname)}`, "cache-control": "no-store" },
  });
}
