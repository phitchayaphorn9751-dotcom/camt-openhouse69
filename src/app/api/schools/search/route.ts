import { NextResponse } from "next/server";
import schools from "@/lib/data/thai-schools.json";

const MAX_RESULTS = 30;
type School = { n: string; p: string };

/** ค้นหาชื่อโรงเรียน (ข้อมูลเดียวกับเว็บ CAMT Workshop) — ชื่อที่ขึ้นต้นด้วยคำค้นมาก่อน */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const province = (sp.get("province") ?? "").trim();
  if (!q) return NextResponse.json([]);

  const starts: { name: string; province: string }[] = [];
  const contains: { name: string; province: string }[] = [];
  for (const s of schools as School[]) {
    if (province && s.p !== province) continue;
    const i = s.n.indexOf(q);
    if (i < 0) continue;
    const bare = s.n.replace(/^โรงเรียน\s*/, "");
    (bare.startsWith(q) || i === 0 ? starts : contains).push({ name: s.n, province: s.p });
    if (starts.length >= MAX_RESULTS) break;
  }
  return NextResponse.json([...starts, ...contains].slice(0, MAX_RESULTS));
}
