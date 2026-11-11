import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { cached, bust } from "@/lib/memo";

/**
 * ของรางวัลที่แอดมินใส่ไว้ (ตาราง prizes)
 * stock = จำนวนที่เตรียมไว้ · won = จำนวนที่สุ่มได้ไปแล้ว (ระบบนับเอง) · คงเหลือ = stock − won → แก้ชื่อ/จำนวน/น้ำหนักระหว่างแจกไม่ทำให้ยอดเพี้ยน
 * ตารางยังไม่ถูกสร้าง = ถือว่ายังไม่เปิดระบบสุ่มรางวัล (กลับไปใช้ตั๋วของที่ระลึกแบบเดิม)
 */
export type Prize = { id: string; label: string; weight: number | null; stock: number | null; won: number; day: string | null; active: boolean; sort: number };
const COLS = "id, label, weight, stock, won, day, active, sort";
export const remaining = (p: Prize) => (p.stock == null ? Infinity : Math.max(p.stock - p.won, 0));
/** น้ำหนักที่ใช้จริง: ไม่ได้ตั้ง = ตามจำนวนที่เหลือ (หยิบจากถุง) · ไม่จำกัดจำนวนและไม่ตั้งน้ำหนัก = 1 */
export const effWeight = (p: Prize) => p.weight ?? (p.stock == null ? 1 : remaining(p));

/** วันที่วันนี้ตามเวลาไทย (YYYY-MM-DD) ใช้เลือกรางวัลของวัน */
export const todayBkk = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
/** รางวัลที่สุ่มได้ในวันนี้: เปิดใช้งาน + (ทุกวัน หรือตรงกับวันนี้) + ยังเหลือ */
export const drawable = (p: Prize, day = todayBkk()) => p.active && (p.day == null || p.day === day) && remaining(p) > 0;

export async function listPrizes(): Promise<Prize[]> {
  const { data, error } = await db().from("prizes").select(COLS).order("sort").order("created_at");
  if (error) return [];
  return (data ?? []) as Prize[];
}

/** เปิดระบบสุ่มรางวัลหรือไม่ (มีรางวัลที่เปิดใช้งานอย่างน้อย 1 รายการ) — แคชสั้นๆ เพราะหน้าตั๋วเรียกบ่อย */
export const prizesEnabled = () => cached("prizes:enabled", 5_000, async () => (await listPrizes()).some((p) => p.active));
/** ชื่อรางวัลปัจจุบันตาม id (แก้ชื่อภายหลังแล้วผู้ที่สุ่มได้ไปแล้วเห็นชื่อใหม่) */
export const prizeLabels = () => cached("prizes:labels", 5_000, async () => new Map((await listPrizes()).map((p) => [p.id, p.label] as const)));
export const SOLD_OUT_DEFAULT = "ขณะนี้ของรางวัลหมดแล้ว ขอบคุณที่มาร่วมงาน CAMT Nextopia";
/** ข้อความที่แสดงเมื่อของรางวัลหมด (แอดมินกรอกเองในหน้าของรางวัล เก็บใน settings key "prize_soldout") */
export async function getSoldOutMessage(): Promise<string> {
  const { data } = await db().from("settings").select("value").eq("key", "prize_soldout").maybeSingle();
  return typeof data?.value === "string" && data.value.trim() ? data.value.trim() : SOLD_OUT_DEFAULT;
}
/** สถานะระบบรางวัลตอนนี้ (แคชสั้นๆ): เปิดอยู่ไหม · ยังมีของให้สุ่มวันนี้ไหม · ข้อความเมื่อหมด */
export const prizeInfo = () => cached("prizes:info", 5_000, async () => {
  const list = await listPrizes();
  return { enabled: list.some((p) => p.active), drawable: list.some((p) => drawable(p)), message: await getSoldOutMessage() };
});
export const bustPrizes = () => { bust("prizes:enabled"); bust("prizes:labels"); bust("prizes:info"); };

/** สุ่มถ่วงน้ำหนักจากรางวัลที่ยังสุ่มได้ */
export function weightedPick(avail: Prize[]): Prize | null {
  const total = avail.reduce((n, p) => n + effWeight(p), 0);
  if (!avail.length || total <= 0) return null;
  let r = randomInt(total);
  for (const p of avail) { const w = effWeight(p); if (r < w) return p; r -= w; }
  return avail[avail.length - 1];
}

/**
 * จองรางวัล 1 ชิ้นแบบกันชนกัน (compare-and-swap: เขียนเมื่อ won ยังเท่าที่อ่านมา และ stock ยังเหลือ ณ ตอนเขียน)
 * หลายคนกดพร้อมกันหรือแอดมินแก้จำนวนระหว่างนั้น ก็ไม่เกินจำนวนที่มีจริง — คืนรางวัลที่ได้ หรือ null ถ้าไม่เหลือให้สุ่ม
 */
export async function reservePrize(): Promise<Prize | null> {
  const sb = db();
  for (let attempt = 0; attempt < 12; attempt++) {
    const pick = weightedPick((await listPrizes()).filter((p) => drawable(p)));
    if (!pick) return null;
    const { data } = await sb.from("prizes").update({ won: pick.won + 1 }).eq("id", pick.id).eq("won", pick.won).eq("active", true)
      .or(`stock.is.null,stock.gt.${pick.won}`).select(COLS);
    if (data && data.length) return data[0] as Prize;
  }
  return null;
}

/** คืนรางวัล 1 ชิ้น (ยกเลิกการสุ่ม / บันทึกคนไม่สำเร็จ) */
export async function releasePrize(id: string): Promise<void> {
  const sb = db();
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data: p } = await sb.from("prizes").select("won").eq("id", id).maybeSingle();
    if (!p || p.won <= 0) return;
    const { data } = await sb.from("prizes").update({ won: p.won - 1 }).eq("id", id).eq("won", p.won).select("id");
    if (data && data.length) return;
  }
}

/** จดประวัติการเติม/ปรับจำนวน (ตารางประวัติยังไม่ถูกสร้าง = ข้าม ไม่ขวางการทำงาน คืน false) */
export async function logStock(row: { prize_id: string; label: string; delta: number; stock_after: number | null; note?: string | null }): Promise<boolean> {
  if (row.delta === 0) return true;
  const { error } = await db().from("prize_stock_log").insert({ ...row, note: row.note?.trim().slice(0, 200) || null });
  return !error;
}

/**
 * เติมจำนวนรางวัล (amount ติดลบ = ลด ไม่ต่ำกว่า 0) แบบกันสองคนเติมพร้อมกันแล้วยอดทับกัน (compare-and-swap บนคอลัมน์ stock)
 * พร้อมจดประวัติ วัน-เวลา-จำนวน — คืนจำนวนรวมใหม่ และสถานะการจดประวัติ
 */
export async function restockPrize(id: string, amount: number, note?: string | null): Promise<{ ok: true; stock: number; logged: boolean } | { ok: false; status: number; error: string }> {
  const sb = db();
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data: p } = await sb.from("prizes").select("id, label, stock").eq("id", id).maybeSingle();
    if (!p) return { ok: false, status: 404, error: "ไม่พบรางวัลนี้" };
    if (p.stock == null) return { ok: false, status: 409, error: "รางวัลนี้ไม่จำกัดจำนวน ไม่ต้องเติม" };
    const next = Math.max(0, p.stock + amount);
    const { data: done } = await sb.from("prizes").update({ stock: next }).eq("id", p.id).eq("stock", p.stock).select("id");
    if (done && done.length) {
      const logged = await logStock({ prize_id: p.id, label: p.label as string, delta: next - p.stock, stock_after: next, note });
      bustPrizes();
      return { ok: true, stock: next, logged };
    }
  }
  return { ok: false, status: 409, error: "มีการแก้ไขพร้อมกัน กรุณาลองใหม่" };
}
