"use client";
import { useCallback, useEffect, useState } from "react";

type Slot = { key: string; label: string; registered: number; checkedIn: number; level: "day" | "slot" | "none" };
type Person = { id: string; code: string; name: string; school: string | null; source: string; slot: string | null; checkedInAt: string | null };
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const num = (n: number) => n.toLocaleString("th-TH");

/** หน้าเช็คอิน: เลือกรอบเวลาเยี่ยมชม (ตามที่ลงทะเบียนไว้) → ดูจำนวนลงทะเบียน/เช็คอินแล้ว/ยังไม่มา และรายชื่อของรอบนั้น */
export default function SlotRoster() {
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [total, setTotal] = useState({ registered: 0, checkedIn: 0 });
  const [people, setPeople] = useState<Person[]>([]);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/checkin/slots?slot=${encodeURIComponent(slot)}`, { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      setSlots(j.slots ?? []); setTotal(j.total ?? { registered: 0, checkedIn: 0 }); setPeople(j.people ?? []); setReady(true);
    } catch { /* ลองใหม่รอบถัดไป */ }
  }, [slot]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 8000); return () => clearInterval(t); }, [load]);

  const cur = slot ? slots.find((s) => s.key === slot) : undefined;
  const reg = cur ? cur.registered : total.registered;
  const inn = cur ? cur.checkedIn : total.checkedIn;
  const shown = people.filter((p) => filter === "all" || (filter === "in" ? !!p.checkedInAt : !p.checkedInAt));

  return (
    <section className="card mx-auto mt-4 w-full max-w-4xl p-4 md:p-5">
      <h2 className="text-[1rem] font-extrabold md:text-lg">รายชื่อตามรอบเวลา</h2>
      <p className="mt-0.5 text-[0.8125rem] text-muted">รอบเวลาตามที่ลงทะเบียนไว้ในฟอร์ม · เลือกรอบเพื่อดูจำนวนและรายชื่อ</p>
      <select className="field mt-3 w-full" value={slot} onChange={(e) => { setSlot(e.target.value); setFilter("all"); }} aria-label="เลือกรอบเวลา">
        <option value="">ทุกรอบ — ลงทะเบียน {num(total.registered)} · เช็คอินแล้ว {num(total.checkedIn)}</option>
        {slots.map((s) => (
          <option key={s.key} value={s.key}>{s.level === "slot" ? "   " : ""}{s.label} — ลงทะเบียน {num(s.registered)} · เช็คอินแล้ว {num(s.checkedIn)}</option>
        ))}
      </select>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">ลงทะเบียน</p><p className="mt-0.5 text-xl font-extrabold leading-none">{num(reg)}</p></div>
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">เช็คอินแล้ว</p><p className="mt-0.5 text-xl font-extrabold leading-none text-emerald-600">{num(inn)}</p></div>
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">ยังไม่มา</p><p className="mt-0.5 text-xl font-extrabold leading-none text-amber-600">{num(Math.max(reg - inn, 0))}</p></div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {([["all", "ทั้งหมด"], ["in", "เช็คอินแล้ว"], ["out", "ยังไม่เช็คอิน"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full border px-3.5 py-1 text-[0.8125rem] font-bold ${filter === k ? "border-brand bg-brand text-white" : "border-line bg-surface text-muted hover:text-ink"}`}>{l}</button>
        ))}
      </div>

      {!ready ? <p className="py-6 text-center text-muted">กำลังโหลด...</p> : shown.length === 0 ? <p className="py-6 text-center text-[0.875rem] text-muted">ไม่มีรายชื่อ</p> : (
        <ul className="mt-3 max-h-[30rem] divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {shown.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[0.9375rem] font-bold">{p.name}</p>
                <p className="truncate text-[0.8125rem] text-muted">{p.code}{p.school ? ` · ${p.school}` : ""}{!slot && p.slot ? ` · ${p.slot}` : ""}</p>
              </div>
              <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.75rem] font-bold ${p.checkedInAt ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{p.checkedInAt ? `✓ ${time(p.checkedInAt)} น.` : "ยังไม่มา"}</span>
            </li>
          ))}
        </ul>
      )}
      {people.length >= 2000 && <p className="mt-2 text-[0.75rem] text-muted">แสดง 2,000 รายแรก</p>}
    </section>
  );
}
