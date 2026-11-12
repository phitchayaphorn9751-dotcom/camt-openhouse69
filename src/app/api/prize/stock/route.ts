import { NextResponse } from "next/server";
import { requireAny } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { listPrizes } from "@/lib/prizes";

export const dynamic = "force-dynamic";

type X = { prize?: { id: string; label: string; at: string }; reward?: { at: string } };

/** ฝ่ายของรางวัล (และแอดมิน): ดูรายการ จำนวนคงเหลือ และรายชื่อผู้ที่สุ่มได้รางวัล — อ่านอย่างเดียว */
export async function GET() {
  if (!(await requireAny("prize"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const [prizes, { data }] = await Promise.all([
    listPrizes(),
    fetchAll(() => db().from("participants").select("id, code, name, school, extra").not("extra->prize", "is", null).order("id")),
  ]);
  const labelOf = new Map(prizes.map((p) => [p.id, p.label]));
  const winners = ((data ?? []) as unknown as { id: string; code: string; name: string; school: string | null; extra: X }[])
    .map((r) => ({ id: r.id, code: r.code, name: r.name, school: r.school, prize: labelOf.get(r.extra.prize!.id) ?? r.extra.prize!.label, drawnAt: r.extra.prize!.at, redeemedAt: r.extra.reward?.at ?? null }))
    .sort((a, b) => b.drawnAt.localeCompare(a.drawnAt));
  return NextResponse.json({ prizes, winners }, { headers: { "Cache-Control": "no-store" } });
}
