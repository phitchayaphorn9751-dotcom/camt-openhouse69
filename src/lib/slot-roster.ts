import { db } from "@/lib/db";
import { SLOT_OPTIONS, bucketLabel, slotBucket, slotKey } from "@/lib/slot";

type Row = { id: string; code: string; name: string; school: string | null; source: string; extra: { slot?: string; slotKey?: string } | null };

/** สรุปรอบเวลาเยี่ยมชม: จำนวนลงทะเบียน/เช็คอินแล้วต่อรอบ (รวมต่อวันด้วย) และรายชื่อของรอบที่เลือก */
export async function slotRoster(want: string) {
  const sb = db();
  const [pRes, cRes] = await Promise.all([
    sb.from("participants").select("id, code, name, school, source, extra").limit(20000),
    sb.from("checkins").select("participant_id, checked_in_at").limit(20000),
  ]);
  if (pRes.error || cRes.error) throw new Error("query failed");
  const at = new Map((cRes.data ?? []).map((c) => [c.participant_id as string, c.checked_in_at as string]));
  const rows = ((pRes.data ?? []) as unknown as Row[]).map((p) => ({ ...p, bucket: slotBucket(p.extra?.slot, p.extra?.slotKey), at: at.get(p.id) ?? null }));

  const count = new Map<string, { registered: number; checkedIn: number }>();
  const bump = (k: string, inn: boolean) => { const c = count.get(k) ?? { registered: 0, checkedIn: 0 }; c.registered++; if (inn) c.checkedIn++; count.set(k, c); };
  for (const o of SLOT_OPTIONS) { const k = slotKey(o); if (k) count.set(k, { registered: 0, checkedIn: 0 }); } // แสดงรอบตามฟอร์มลงทะเบียนครบ แม้ยังไม่มีคน
  for (const r of rows) { bump(r.bucket, !!r.at); if (r.bucket !== "none") bump(`day:${r.bucket.slice(0, 10)}`, !!r.at); }

  const days = [...new Set([...count.keys()].filter((k) => k !== "none" && !k.startsWith("day:")).map((k) => k.slice(0, 10)))].sort();
  const slots: { key: string; label: string; registered: number; checkedIn: number; level: "day" | "slot" | "none" }[] = [];
  for (const d of days) {
    const all = count.get(`day:${d}`) ?? { registered: 0, checkedIn: 0 };
    slots.push({ key: `day:${d}`, label: `${bucketLabel(d).replace(" (ไม่ระบุเวลา)", "")} · ทั้งวัน`, ...all, level: "day" });
    for (const k of [...count.keys()].filter((x) => !x.startsWith("day:") && x !== "none" && x.slice(0, 10) === d).sort()) slots.push({ key: k, label: bucketLabel(k), ...count.get(k)!, level: "slot" });
  }
  const none = count.get("none");
  if (none) slots.push({ key: "none", label: "ไม่ระบุรอบ", ...none, level: "none" });
  const total = { registered: rows.length, checkedIn: rows.filter((r) => r.at).length };

  const pick = want ? rows.filter((r) => (want.startsWith("day:") ? r.bucket !== "none" && r.bucket.slice(0, 10) === want.slice(4) : r.bucket === want)) : rows;
  const people = pick
    .map((r) => ({ id: r.id, code: r.code, name: r.name, school: r.school, source: r.source, slot: r.bucket === "none" ? null : bucketLabel(r.bucket), checkedInAt: r.at }))
    .sort((a, b) => (a.checkedInAt ? 0 : 1) - (b.checkedInAt ? 0 : 1) || a.name.localeCompare(b.name, "th"))
    .slice(0, 2000);
  return { slots, total, people, shown: pick.length };
}
