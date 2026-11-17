import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { BRANCHES } from "@/lib/queue";
import { listPrizes, remaining } from "@/lib/prizes";

export type Bar = { label: string; n: number };
export type DashDetail = {
  slots: Bar[]; levels: Bar[]; provinces: Bar[]; schools: Bar[];
  hours: Record<string, Bar[]>; // วัน -> ชั่วโมง -> จำนวนเช็คอิน
  queue: { days: string[]; branches: { id: string; name: string; issued: number; done: number; cancelled: number; byDay: Record<string, { issued: number; done: number; cancelled: number }> }[]; dayTotals: Record<string, { issued: number; done: number; cancelled: number }>; avgMin: number | null; overTen: number; done: number; byDay: Record<string, number> };
  prizes: { days: { day: string; stock: number; won: number }[]; items: { label: string; day: string | null; stock: number | null; won: number; left: number | null }[]; soldOut: number };
};

const bkk = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", hour12: false, ...o }).format(new Date(iso));
const top = (m: Map<string, number>, k: number): Bar[] => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([label, n]) => ({ label, n }));
const inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
const MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

function levelGroup(v?: string): string {
  const t = (v ?? "").trim();
  if (!t) return "ไม่ระบุ";
  if (/ปวช|ปวส/.test(t)) return "ปวช. / ปวส.";
  if (/ประถม|ป\.\s?\d/.test(t)) return "ประถมศึกษา";
  if (/ปลาย|ม\.?\s?[456]\b|ปีที่\s?[456]\b/.test(t)) return "ม.ปลาย (ม.4–6)";
  if (/ต้น|ม\.?\s?[123]\b|ปีที่\s?[123]\b/.test(t)) return "ม.ต้น (ม.1–3)";
  return "อื่น ๆ / ปริญญาตรี";
}
const schoolKey = (s: string) => s.replace(/^\s*(โรงเรียน|รร\.?)\s*/, "").replace(/\s+/g, " ").trim();

/** ข้อมูลประกอบหน้า Dashboard แบบแยกหัวข้อ (ไม่ต้องสดทุก 5 วินาที — โหลดตอนเปิดหน้า) */
export async function getDashDetail(): Promise<DashDetail> {
  const sb = db();
  const [ps, ck, tk, prizes] = await Promise.all([
    fetchAll(() => sb.from("participants").select("school, extra").order("id")),
    fetchAll(() => sb.from("checkins").select("checked_in_at").order("checked_in_at", { ascending: true }).order("id")),
    fetchAll(() => sb.from("queue_tickets").select("branch, status, event_date, started_at, finished_at").order("event_date").order("branch").order("num")),
    listPrizes(),
  ]);
  const slot = new Map<string, number>(), level = new Map<string, number>(), prov = new Map<string, number>(), school = new Map<string, number>();
  for (const p of (ps.data ?? []) as { school: string | null; extra: { slot?: string; slotKey?: string; level?: string; province?: string } | null }[]) {
    const x = p.extra ?? {};
    if (x.slotKey) inc(slot, x.slotKey);
    inc(level, levelGroup(x.level));
    if (x.province?.trim()) inc(prov, x.province.trim());
    if (p.school?.trim()) inc(school, schoolKey(p.school));
  }
  const slotBars = [...slot.entries()].sort().map(([k, n]) => { const [d, t] = k.split(" "); const [, m, da] = d.split("-").map(Number); return { label: `${da} ${MON[m - 1]} · ${t}`, n }; });
  const order = ["ม.ปลาย (ม.4–6)", "ม.ต้น (ม.1–3)", "ปวช. / ปวส.", "ประถมศึกษา", "อื่น ๆ / ปริญญาตรี", "ไม่ระบุ"];
  const levels = order.filter((k) => level.has(k)).map((k) => ({ label: k, n: level.get(k)! }));

  const hours: Record<string, Map<string, number>> = {};
  for (const r of (ck.data ?? []) as { checked_in_at: string }[]) { const d = bkk(r.checked_in_at, { year: "numeric", month: "2-digit", day: "2-digit" }); inc((hours[d] ??= new Map()), `${bkk(r.checked_in_at, { hour: "2-digit" }).padStart(2, "0")}:00`); }
  const hoursOut: Record<string, Bar[]> = {};
  for (const [d, m] of Object.entries(hours)) hoursOut[d] = [...m.entries()].sort().map(([label, n]) => ({ label, n }));

  type T = { branch: string; status: string; event_date: string; started_at: string | null; finished_at: string | null };
  const tickets = (tk.data ?? []) as T[];
  const qDays = [...new Set(["2026-11-12", "2026-11-13", ...tickets.map((x) => x.event_date)])].sort();
  const cnt = (xs: T[]) => ({ issued: xs.length, done: xs.filter((x) => x.status === "done").length, cancelled: xs.filter((x) => x.status === "cancelled" || x.status === "skipped").length });
  const branches = BRANCHES.map((b) => {
    const t = tickets.filter((x) => x.branch === b.id);
    return { id: b.id as string, name: b.name as string, ...cnt(t), byDay: Object.fromEntries(qDays.map((d) => [d, cnt(t.filter((x) => x.event_date === d))])) };
  });
  const dayTotals = Object.fromEntries(qDays.map((d) => [d, cnt(tickets.filter((x) => x.event_date === d))]));
  const secs = tickets.filter((x) => x.status === "done").map((x) => (Date.parse(x.finished_at ?? "") - Date.parse(x.started_at ?? "")) / 1000).filter((x) => Number.isFinite(x) && x >= 0);
  const byDay: Record<string, number> = {};
  for (const x of tickets) byDay[x.event_date] = (byDay[x.event_date] ?? 0) + 1;

  const dayMap = new Map<string, { stock: number; won: number }>();
  for (const p of prizes) { const k = p.day ?? "ทุกวัน"; const c = dayMap.get(k) ?? { stock: 0, won: 0 }; c.stock += p.stock ?? 0; c.won += p.won; dayMap.set(k, c); }
  return {
    slots: slotBars, levels, provinces: top(prov, 10), schools: top(school, 8), hours: hoursOut,
    queue: { days: qDays, branches, dayTotals, avgMin: secs.length ? secs.reduce((a, b) => a + b, 0) / secs.length / 60 : null, overTen: secs.filter((x) => x > 600).length, done: secs.length, byDay },
    prizes: {
      days: [...dayMap.entries()].sort().map(([day, v]) => ({ day, ...v })),
      items: prizes.filter((p) => p.won > 0 || p.active).sort((a, b) => b.won - a.won).map((p) => ({ label: p.label, day: p.day, stock: p.stock, won: p.won, left: p.stock == null ? null : remaining(p) })),
      soldOut: prizes.filter((p) => p.stock != null && remaining(p) === 0).length,
    },
  };
}
