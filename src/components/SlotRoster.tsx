"use client";
import { useCallback, useEffect, useState } from "react";

type Slot = { key: string; label: string; count: number; level: "all" | "day" | "period" };
type Person = { key: string; code: string; name: string; school: string | null; source: string; at: string; date: string; period: "เช้า" | "บ่าย" };
type Summary = { total: number; morning: number; afternoon: number; day: string };
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const num = (n: number) => n.toLocaleString("th-TH");

/** หน้าเช็คอิน: นับคนที่เช็คอินแล้ว "ต่อวัน ต่อช่วงเช้า/บ่าย" จากเวลาเช็คอินจริง · เลือกช่วงเพื่อดูรายชื่อ (เช้า = ก่อน 12:00 น.) */
export default function SlotRoster() {
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [summary, setSummary] = useState<Summary>({ total: 0, morning: 0, afternoon: 0, day: "ทุกวัน" });
  const [people, setPeople] = useState<Person[]>([]);
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/checkin/slots?slot=${encodeURIComponent(slot)}`, { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      setSlots(j.slots ?? []); setSummary(j.summary); setPeople(j.people ?? []); setReady(true);
    } catch { /* ลองใหม่รอบถัดไป */ }
  }, [slot]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 8000); return () => clearInterval(t); }, [load]);

  const dayOf = (k: string) => (k.startsWith("day:") ? k.slice(4) : k.split("|")[0]);

  return (
    <section className="card mx-auto mt-4 w-full max-w-4xl p-4 md:p-5">
      <h2 className="text-[1rem] font-extrabold md:text-lg">จำนวนเช็คอินตามวันและช่วงเวลา</h2>
      <p className="mt-0.5 text-[0.8125rem] text-muted">นับจากเวลาที่เช็คอินจริง · เช้า = ก่อน 12:00 น. · บ่าย = 12:00 น. เป็นต้นไป</p>
      <select className="field mt-3 w-full" value={slot} onChange={(e) => setSlot(e.target.value)} aria-label="เลือกวันและช่วงเวลา">
        {slots.map((s) => (
          <option key={s.key} value={s.key}>{s.level === "period" ? `   ${s.label}` : s.label} — เช็คอิน {num(s.count)} คน</option>
        ))}
      </select>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">{summary.day} · ทั้งหมด</p><p className="mt-0.5 text-xl font-extrabold leading-none text-brand">{num(summary.total)}</p></div>
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">ช่วงเช้า</p><p className="mt-0.5 text-xl font-extrabold leading-none">{num(summary.morning)}</p></div>
        <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">ช่วงบ่าย</p><p className="mt-0.5 text-xl font-extrabold leading-none">{num(summary.afternoon)}</p></div>
      </div>

      <h3 className="mb-2 mt-4 text-[0.9375rem] font-bold">รายชื่อ {ready ? `(${num(people.length)})` : ""}</h3>
      {!ready ? <p className="py-6 text-center text-muted">กำลังโหลด...</p> : people.length === 0 ? <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีคนเช็คอินในช่วงนี้</p> : (
        <ul className="max-h-[30rem] divide-y divide-line overflow-y-auto rounded-xl border border-line">
          {people.map((p) => (
            <li key={p.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[0.9375rem] font-bold">{p.name}{p.source === "walkin" ? <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 align-middle text-[0.6875rem] font-semibold text-slate-600">Walk-in</span> : null}</p>
                <p className="truncate text-[0.8125rem] text-muted">{p.code}{p.school ? ` · ${p.school}` : ""}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[0.875rem] font-bold">{time(p.at)} น.</p>
                <p className="text-[0.75rem] text-muted">{slot && dayOf(slot) ? "" : `${p.date} · `}{p.period}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {people.length >= 2000 && <p className="mt-2 text-[0.75rem] text-muted">แสดง 2,000 รายล่าสุด</p>}
    </section>
  );
}
