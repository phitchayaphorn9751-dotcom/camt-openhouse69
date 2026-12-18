"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import WinnersExport from "@/components/admin/WinnersExport";

type Prize = { id: string; label: string; stock: number | null; won: number; day: string | null; active: boolean };
type Winner = { id: string; code: string; name: string; school: string | null; prize: string; drawnAt: string; redeemedAt: string | null };

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
const dayLabel = (d: string | null) => (d == null ? "ทุกวัน" : new Date(`${d}T00:00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" }));
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const remaining = (p: Prize) => (p.stock == null ? Infinity : Math.max(p.stock - p.won, 0));
const num = (n: number) => n.toLocaleString("th-TH");
/** เขียว = ปกติ · เหลือง = เหลือไม่เกิน 10% · แดง = หมด · เทา = ไม่จำกัดจำนวน */
const tone = (p: Prize) => {
  if (p.stock == null) return "border-line bg-surface-2 text-ink";
  const rem = remaining(p);
  if (rem === 0) return "border-red-300 bg-red-50 text-red-600";
  if (rem <= p.stock * 0.1) return "border-amber-300 bg-amber-50 text-amber-700";
  return "border-emerald-300 bg-emerald-50 text-emerald-700";
};

/** ฝ่ายของรางวัล: รายการ "เหลือกี่ชิ้นจากกี่ชิ้น" + ผู้ที่สุ่มได้รางวัล (อ่านอย่างเดียว รีเฟรชเองทุก 6 วินาที) */
export default function PrizeStockView() {
  const [prizes, setPrizes] = useState<Prize[] | null>(null);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [tab, setTab] = useState("now");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/prize/stock", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const j = await r.json();
      setPrizes(j.prizes ?? []); setWinners(j.winners ?? []); setErr("");
    } catch { setErr("โหลดไม่สำเร็จ กำลังลองใหม่..."); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 6000); return () => clearInterval(t); }, [load]);

  const day0 = today();
  const tabs = useMemo(() => {
    const days = [...new Set((prizes ?? []).map((p) => p.day).filter((d): d is string => !!d))].sort();
    return [["now", "วันนี้"], ...days.map((d) => [d, dayLabel(d)]), ["all", "ทั้งหมด"]] as [string, string][];
  }, [prizes]);
  const shown = (prizes ?? []).filter((p) => (tab === "all" ? true : p.day == null || p.day === (tab === "now" ? day0 : tab)));
  const finite = shown.filter((p) => p.stock != null);
  const totalLeft = finite.reduce((n, p) => n + remaining(p), 0);
  const totalAll = finite.reduce((n, p) => n + (p.stock ?? 0), 0);
  const soldOut = finite.filter((p) => remaining(p) === 0).length;

  return (
    <div className="space-y-4">
      {err && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-800">{err}</p>}
      <section className="card p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-full border px-4 py-1.5 text-[0.875rem] font-bold ${tab === k ? "border-brand bg-brand text-white" : "border-line bg-surface text-muted hover:text-ink"}`}>{label}</button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">คงเหลือรวม</p><p className="mt-0.5 text-xl font-extrabold leading-none text-brand">{num(totalLeft)}<span className="ml-1 text-[0.75rem] font-semibold text-muted">/ {num(totalAll)}</span></p></div>
          <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">แจกไปแล้ว</p><p className="mt-0.5 text-xl font-extrabold leading-none">{num(totalAll - totalLeft)}</p></div>
          <div className="rounded-xl bg-surface-2 p-3"><p className="text-[0.75rem] font-semibold text-muted">หมดแล้ว</p><p className="mt-0.5 text-xl font-extrabold leading-none text-red-600">{num(soldOut)}<span className="ml-1 text-[0.75rem] font-semibold text-muted">รายการ</span></p></div>
        </div>
      </section>

      <section className="card p-4 md:p-5">
        <h2 className="mb-3 text-[1rem] font-extrabold md:text-lg">รายการของรางวัล {prizes ? `(${shown.length})` : ""}</h2>
        {prizes == null ? <p className="py-6 text-center text-muted">กำลังโหลด...</p> : shown.length === 0 ? <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีของรางวัล</p> : (
          <ul className="max-h-[39rem] divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {shown.map((p) => {
              const rem = remaining(p);
              return (
                <li key={p.id} className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${p.active ? "" : "bg-surface-2 opacity-70"}`}>
                  <div className="min-w-0">
                    <p className="break-words text-[0.9375rem] font-bold leading-snug">{p.label}</p>
                    <p className="text-[0.75rem] text-muted">{tab === "all" || p.day == null ? dayLabel(p.day) : ""}{!p.active ? " · ปิดอยู่" : ""}</p>
                  </div>
                  <span className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1 text-[0.9375rem] font-extrabold ${tone(p)}`}>
                    {p.stock == null ? `ไม่จำกัด · แจก ${num(p.won)}` : rem === 0 ? `หมด (0/${num(p.stock)})` : `เหลือ ${num(rem)}/${num(p.stock)}`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card p-4 md:p-5">
        <h2 className="mb-3 text-[1rem] font-extrabold md:text-lg">ผู้ที่สุ่มได้รางวัล {winners.length ? `(${winners.length})` : ""}</h2>
        <WinnersExport winners={winners} />
        {winners.length === 0 ? <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีใครสุ่มได้รางวัล</p> : (
          <ul className="max-h-[30rem] divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {winners.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[0.9375rem] font-bold">{w.name}</p>
                  <p className="truncate text-[0.8125rem] text-muted">{w.code}{w.school ? ` · ${w.school}` : ""} · สุ่มได้ {time(w.drawnAt)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[0.875rem] font-bold">{w.prize}</p>
                  <p className={`text-[0.75rem] font-semibold ${w.redeemedAt ? "text-emerald-600" : "text-amber-600"}`}>{w.redeemedAt ? `รับแล้ว ${time(w.redeemedAt)}` : "รอรับของ"}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
