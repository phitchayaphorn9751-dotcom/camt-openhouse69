import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { bustPrizes, getSoldOutMessage, listPrizes, logStock, restockPrize } from "@/lib/prizes";
import { voidPrize } from "@/lib/reward-server";

export const dynamic = "force-dynamic";
const unauthorized = () => NextResponse.json({ error: "unauthorized" }, { status: 401 });
const noStore = { headers: { "Cache-Control": "no-store" } };
const fields = z.object({
  label: z.string().trim().min(1).max(80),
  weight: z.number().int().min(1).max(100000).nullable(), // null = ตามจำนวนที่เหลือ (หยิบจากถุง)
  stock: z.number().int().min(0).max(100000).nullable(), // null = ไม่จำกัด (รางวัลปลอบใจ)
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(), // null = ทุกวัน
  active: z.boolean(),
});

type X = { prize?: { id: string; label: string; at: string }; reward?: { at: string } };

/** รายการของรางวัล + ผู้ที่สุ่มได้ + ยอดที่นับจริงจากรายชื่อ (ไว้เทียบกับตัวนับ won) — เฉพาะแอดมิน */
export async function GET() {
  if (!(await requireRole("admin"))) return unauthorized();
  const sb = db();
  const t = await sb.from("prizes").select("id").limit(1);
  if (t.error) return NextResponse.json({ error: "ยังไม่ได้สร้างตารางของรางวัล (รันไฟล์ SQL 0007_prizes.sql ใน Supabase ก่อน)", prizes: [], winners: [], actual: {}, soldOutMessage: "", log: [], logReady: false }, { status: 200, ...noStore });
  const logRes = await sb.from("prize_stock_log").select("id, prize_id, label, delta, stock_after, note, created_at").order("created_at", { ascending: false }).limit(300);
  const [soldOutMessage, prizes, { data }] = await Promise.all([getSoldOutMessage(), listPrizes(), fetchAll(() => sb.from("participants").select("id, code, name, school, extra").not("extra->prize", "is", null).order("id"))]);
  const labelOf = new Map(prizes.map((p) => [p.id, p.label]));
  const winners = ((data ?? []) as unknown as { id: string; code: string; name: string; school: string | null; extra: X }[])
    .map((r) => ({ id: r.id, code: r.code, name: r.name, school: r.school, prize: labelOf.get(r.extra.prize!.id) ?? r.extra.prize!.label, prizeId: r.extra.prize!.id, drawnAt: r.extra.prize!.at, redeemedAt: r.extra.reward?.at ?? null }))
    .sort((a, b) => b.drawnAt.localeCompare(a.drawnAt));
  const actual: Record<string, number> = {};
  for (const w of winners) actual[w.prizeId] = (actual[w.prizeId] ?? 0) + 1;
  return NextResponse.json({ prizes, winners, actual, soldOutMessage, log: logRes.error ? [] : logRes.data, logReady: !logRes.error }, noStore);
}

/** เพิ่มรางวัล · หรือ {action:"recount"} นับยอด "สุ่มได้แล้ว" ใหม่จากรายชื่อผู้ได้รางวัลจริง (แก้ยอดเพี้ยน) */
export async function POST(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const body = await req.json().catch(() => null);
  const sb = db();
  if (body?.action === "restock") {
    const b = z.object({ id: z.string().uuid(), amount: z.number().int().min(-100000).max(100000).refine((n) => n !== 0, "ใส่จำนวนที่จะเติม"), note: z.string().max(200).optional() }).safeParse(body);
    if (!b.success) return NextResponse.json({ error: "ใส่จำนวนที่จะเติม (เลขเต็ม ติดลบ = ลดจำนวน)" }, { status: 400 });
    const r = await restockPrize(b.data.id, b.data.amount, b.data.note);
    return r.ok ? NextResponse.json({ ok: true, stock: r.stock, logged: r.logged }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  if (body?.action === "message") {
    const text = typeof body.text === "string" ? body.text.trim().slice(0, 400) : "";
    const { error } = text ? await sb.from("settings").upsert({ key: "prize_soldout", value: text }) : await sb.from("settings").delete().eq("key", "prize_soldout");
    if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
    bustPrizes();
    return NextResponse.json({ ok: true });
  }
  if (body?.action === "recount") {
    const { data } = await fetchAll(() => sb.from("participants").select("extra").not("extra->prize", "is", null).order("id"));
    const actual: Record<string, number> = {};
    for (const r of (data ?? []) as unknown as { extra: X }[]) { const id = r.extra.prize?.id; if (id) actual[id] = (actual[id] ?? 0) + 1; }
    for (const p of await listPrizes()) await sb.from("prizes").update({ won: actual[p.id] ?? 0 }).eq("id", p.id);
    bustPrizes();
    return NextResponse.json({ ok: true });
  }
  const b = fields.omit({ active: true }).safeParse(body);
  if (!b.success) return NextResponse.json({ error: "กรอกชื่อรางวัล และจำนวน (เว้นว่าง = ไม่จำกัด) น้ำหนักโอกาส (เว้นว่าง = ตามจำนวนที่เหลือ)" }, { status: 400 });
  const { count } = await sb.from("prizes").select("id", { count: "exact", head: true });
  const { data: made, error } = await sb.from("prizes").insert({ ...b.data, sort: count ?? 0 }).select("id").single();
  if (error || !made) return NextResponse.json({ error: "เพิ่มไม่สำเร็จ" }, { status: 500 });
  const logged = b.data.stock != null ? await logStock({ prize_id: made.id as string, label: b.data.label, delta: b.data.stock, stock_after: b.data.stock, note: "เพิ่มรางวัลใหม่" }) : true;
  bustPrizes();
  return NextResponse.json({ ok: true, logged });
}

/** แก้รางวัล: ชื่อ/จำนวน/น้ำหนัก/วัน/เปิด-ปิด — แก้ได้ระหว่างแจก มีผลกับการสุ่มครั้งถัดไป ไม่แตะยอดที่สุ่มได้ไปแล้ว */
export async function PATCH(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const b = fields.partial().extend({ id: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  const { id, ...patch } = b.data;
  const sb = db();
  const { data: before } = "stock" in patch ? await sb.from("prizes").select("label, stock").eq("id", id).maybeSingle() : { data: null };
  const { error } = await sb.from("prizes").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  if (before && before.stock != null && patch.stock != null) await logStock({ prize_id: id, label: (patch.label ?? before.label) as string, delta: patch.stock - before.stock, stock_after: patch.stock, note: "แก้ไขจำนวน" });
  bustPrizes();
  return NextResponse.json({ ok: true });
}

/** ลบรางวัล (?id=) เฉพาะที่ยังไม่มีใครสุ่มได้ (ที่สุ่มได้แล้วให้ปิดใช้งานแทน เก็บประวัติไว้) หรือยกเลิกรางวัลของผู้ที่สุ่มได้ ({participantId}) */
export async function DELETE(req: Request) {
  if (!(await requireRole("admin"))) return unauthorized();
  const id = new URL(req.url).searchParams.get("id");
  const sb = db();
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "bad request" }, { status: 400 });
    const { data: p } = await sb.from("prizes").select("won").eq("id", id).maybeSingle();
    if (p && p.won > 0) return NextResponse.json({ error: "ลบไม่ได้ เพราะมีคนสุ่มได้รางวัลนี้แล้ว — ให้ปิดใช้งานแทน" }, { status: 409 });
    const { error } = await sb.from("prizes").delete().eq("id", id);
    if (error) return NextResponse.json({ error: "ลบไม่สำเร็จ" }, { status: 500 });
    bustPrizes();
    return NextResponse.json({ ok: true });
  }
  const b = z.object({ participantId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  return (await voidPrize(b.data.participantId)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "ยกเลิกไม่สำเร็จ" }, { status: 500 });
}
