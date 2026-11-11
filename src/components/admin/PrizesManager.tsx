"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@/components/admin/Icon";
import { confirmDialog, notify } from "@/lib/toast";

type Prize = { id: string; label: string; weight: number | null; stock: number | null; won: number; day: string | null; active: boolean };
type Winner = { id: string; code: string; name: string; school: string | null; prize: string; prizeId: string; drawnAt: string; redeemedAt: string | null };
type Form = { label: string; weight: string; stock: string; day: string };
const DAYS = [["2026-11-12", "12 พ.ย."], ["2026-11-13", "13 พ.ย."]] as const;
const dayLabel = (d: string | null) => (d == null ? "ทุกวัน" : DAYS.find(([k]) => k === d)?.[1] ?? d);
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
const remaining = (p: Prize) => (p.stock == null ? Infinity : Math.max(p.stock - p.won, 0));
const effW = (p: Prize) => p.weight ?? (p.stock == null ? 1 : remaining(p));
const blank: Form = { label: "", weight: "", stock: "", day: "" };

/**
 * จัดการของรางวัลที่ผู้ใช้สุ่มเอง: ชื่อ · จำนวน · น้ำหนักโอกาส (เว้นว่าง = ตามจำนวนที่เหลือ) · วัน · เปิด/ปิด
 * ยอด "สุ่มได้แล้ว" ระบบนับเอง คงเหลือ = จำนวน − สุ่มได้แล้ว จึงเพิ่ม/ลด/แก้ระหว่างแจกได้โดยยอดไม่เพี้ยน
 */
export default function PrizesManager() {
  const [prizes, setPrizes] = useState<Prize[] | null>(null);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [actual, setActual] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Form>(blank);
  const [edit, setEdit] = useState<({ id: string } & Form) | null>(null);
  const [tab, setTab] = useState<string>("now"); // now = วันนี้+ทุกวัน · all · วันที่

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/prizes", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error();
      setPrizes(j.prizes ?? []); setWinners(j.winners ?? []); setActual(j.actual ?? {}); setError(j.error ?? "");
    } catch { setPrizes([]); setError("โหลดไม่สำเร็จ"); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 6000); return () => clearInterval(t); }, [load]);

  const day0 = today();
  const live = useCallback((p: Prize) => p.active && (p.day == null || p.day === day0) && remaining(p) > 0, [day0]);
  // โอกาสออกจริงของแต่ละรางวัลวันนี้ = น้ำหนัก / ผลรวมน้ำหนักของรางวัลที่ยังสุ่มได้
  const chance = useMemo(() => {
    const avail = (prizes ?? []).filter(live);
    const total = avail.reduce((n, p) => n + effW(p), 0);
    return (p: Prize) => (live(p) && total ? (effW(p) / total) * 100 : 0);
  }, [prizes, live]);

  const shown = (prizes ?? []).filter((p) => tab === "all" ? true : tab === "now" ? p.day == null || p.day === day0 : tab === "none" ? p.day == null : p.day === tab);
  const drift = (prizes ?? []).filter((p) => (actual[p.id] ?? 0) !== p.won);

  const parse = (f: Form) => ({ label: f.label, weight: f.weight.trim() === "" ? null : Number(f.weight), stock: f.stock.trim() === "" ? null : Number(f.stock), day: f.day || null });
  async function call(method: "POST" | "PATCH", body: object, ok: string) {
    setBusy(true);
    const r = await fetch("/api/admin/prizes", { method, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { if (ok) notify("success", ok); await load(); return true; }
    notify("error", "ทำรายการไม่สำเร็จ", j.error); return false;
  }
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (await call("POST", parse(form), "เพิ่มของรางวัลแล้ว")) setForm({ ...blank, day: form.day }); };
  const bump = (p: Prize, n: number) => call("PATCH", { id: p.id, stock: Math.max(0, (p.stock ?? 0) + n) }, `เพิ่มจำนวน ${p.label} ${n > 0 ? "+" : ""}${n} แล้ว`);
  async function remove(p: Prize) {
    if (!(await confirmDialog("ลบของรางวัลนี้?", "ลบได้เฉพาะรางวัลที่ยังไม่มีใครสุ่มได้ ถ้าสุ่มได้ไปแล้วให้ปิดใช้งานแทน", { highlight: p.label, okLabel: "ลบ", danger: true }))) return;
    const r = await fetch(`/api/admin/prizes?id=${p.id}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { notify("success", "ลบแล้ว"); await load(); } else notify("error", "ลบไม่ได้", j.error);
  }
  async function voidWinner(w: Winner) {
    if (!(await confirmDialog("ยกเลิกรางวัลของคนนี้?", "คืนของเข้ารายการ และให้เขากดสุ่มใหม่ได้ (ใช้เมื่อสุ่มผิดหรือยังไม่ได้ส่งมอบ)", { highlight: `${w.name} · ${w.prize}`, okLabel: "ยกเลิกรางวัล", danger: true }))) return;
    const r = await fetch("/api/admin/prizes", { method: "DELETE", body: JSON.stringify({ participantId: w.id }) });
    if (r.ok) { notify("success", "ยกเลิกแล้ว"); await load(); } else notify("error", "ยกเลิกไม่สำเร็จ");
  }
  async function recount() {
    if (!(await confirmDialog("นับยอด “สุ่มได้แล้ว” ใหม่?", "ปรับตัวนับของแต่ละรางวัลให้ตรงกับรายชื่อผู้ที่ได้รางวัลจริง (ใช้เมื่อยอดไม่ตรง)", { okLabel: "นับใหม่" }))) return;
    await call("POST", { action: "recount" }, "นับยอดใหม่แล้ว");
  }

  const inp = "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.9375rem]";
  const totalPlan = (prizes ?? []).filter((p) => p.active && p.stock != null && (tab === "all" || p.day == null || p.day === day0)).reduce((n, p) => n + (p.stock ?? 0), 0);
  const noUnlimited = (prizes ?? []).filter(live).length > 0 && !(prizes ?? []).some((p) => p.active && p.stock == null && (p.day == null || p.day === day0));
  const DayTabs = [["now", "วันนี้"], ["all", "ทั้งหมด"], ...DAYS.map(([k, l]) => [k, l]), ["none", "ทุกวัน"]] as const;

  return (
    <div className="space-y-4">
      {error && <div className="card border-amber-300 p-4 text-[0.875rem] text-amber-800">{error}</div>}

      <section className="card p-4 md:p-5">
        <h2 className="mb-1 text-[1rem] font-extrabold md:text-lg">เพิ่มของรางวัล</h2>
        <p className="mb-3 text-[0.8125rem] leading-snug text-muted">
          <b className="text-ink">จำนวน</b> = ชิ้นที่เตรียมไว้ (เว้นว่าง = ไม่จำกัด ใช้เป็นรางวัลปลอบใจ) · <b className="text-ink">น้ำหนักโอกาส</b> เว้นว่าง = ตามจำนวนที่เหลือ (เหมือนหยิบจากถุง จบวันได้ครบตามแผนพอดี แนะนำ) หรือใส่ตัวเลขเอง ยิ่งมากยิ่งออกบ่อย · <b className="text-ink">วัน</b> ใส่ของแต่ละวันแยกกันได้ (จำนวนวันที่ 12 กับ 13 ไม่เท่ากัน)
        </p>
        <form onSubmit={add} className="grid gap-3 md:grid-cols-[1fr_7rem_8rem_9rem_auto] md:items-end">
          <label className="block text-[0.875rem] font-bold">ชื่อรางวัล<input className={`${inp} mt-1 font-normal`} value={form.label} maxLength={80} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="เช่น แฟ้ม" /></label>
          <label className="block text-[0.875rem] font-bold">จำนวน<input className={`${inp} mt-1 font-normal`} type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="ไม่จำกัด" /></label>
          <label className="block text-[0.875rem] font-bold">น้ำหนักโอกาส<input className={`${inp} mt-1 font-normal`} type="number" min={1} value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="ตามที่เหลือ" /></label>
          <label className="block text-[0.875rem] font-bold">วัน
            <select className={`${inp} mt-1 font-normal`} value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
              <option value="">ทุกวัน</option>{DAYS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <button disabled={busy || !form.label.trim()} className="btn !min-h-11">เพิ่ม</button>
        </form>
      </section>

      <section className="card p-4 md:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1rem] font-extrabold md:text-lg">รายการของรางวัล {prizes ? `(${shown.length})` : ""}</h2>
          {prizes && prizes.length > 0 && <span className="text-[0.8125rem] text-muted">แผนรวม {totalPlan.toLocaleString("th-TH")} ชิ้น · สุ่มได้แล้ว {shown.reduce((n, p) => n + p.won, 0).toLocaleString("th-TH")}</span>}
        </div>
        <div className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
          {DayTabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-[10px] border px-3 py-1.5 text-[0.8125rem] font-semibold ${tab === k ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}>{l}</button>)}
        </div>
        {drift.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-800">
            <span>ยอด “สุ่มได้แล้ว” ไม่ตรงกับรายชื่อผู้ได้รางวัลจริง {drift.length} รายการ ({drift.map((p) => `${p.label}: ตัวนับ ${p.won} / จริง ${actual[p.id] ?? 0}`).join(" · ")})</span>
            <button onClick={() => void recount()} className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold">นับใหม่ให้ตรง</button>
          </div>
        )}
        {noUnlimited && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-800">วันนี้ยังไม่มีรางวัลแบบไม่จำกัดจำนวน เมื่อของหมด คนที่กดสุ่มทีหลังจะขึ้นว่ารางวัลหมด</p>}
        {prizes && shown.length === 0 && !error && <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีของรางวัลในหมวดนี้ · เมื่อยังไม่เพิ่มเลย ระบบใช้ตั๋วของที่ระลึกแบบเดิม (เจ้าหน้าที่กดปุ่มแดง) เพิ่มรางวัลแล้วตั๋วจะกลายเป็นปุ่ม “สุ่มรางวัล”</p>}
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {shown.map((p) => {
            const rem = remaining(p);
            return (
              <li key={p.id} className={`px-3.5 py-3 ${p.active ? "" : "bg-surface-2 opacity-70"}`}>
                {edit?.id === p.id ? (
                  <div className="grid gap-2 md:grid-cols-[1fr_6rem_7rem_8rem_auto_auto] md:items-center">
                    <input className={inp} value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} aria-label="ชื่อรางวัล" />
                    <input className={inp} type="number" min={0} value={edit.stock} onChange={(e) => setEdit({ ...edit, stock: e.target.value })} placeholder="ไม่จำกัด" aria-label="จำนวน" />
                    <input className={inp} type="number" min={1} value={edit.weight} onChange={(e) => setEdit({ ...edit, weight: e.target.value })} placeholder="ตามที่เหลือ" aria-label="น้ำหนักโอกาส" />
                    <select className={inp} value={edit.day} onChange={(e) => setEdit({ ...edit, day: e.target.value })} aria-label="วัน"><option value="">ทุกวัน</option>{DAYS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    <button className="btn !min-h-11 !px-4" disabled={busy} onClick={async () => { if (await call("PATCH", { id: p.id, ...parse(edit) }, "บันทึกแล้ว")) setEdit(null); }}>บันทึก</button>
                    <button className="btn btn-ghost !min-h-11 !px-4" onClick={() => setEdit(null)}>ยกเลิก</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[1rem] font-bold">{p.label} <span className="ml-1 rounded bg-surface-2 px-1.5 py-0.5 text-[0.75rem] font-semibold text-muted">{dayLabel(p.day)}</span>{!p.active && <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[0.75rem] font-semibold text-slate-600">ปิดใช้งาน</span>}</p>
                      <p className="text-[0.8125rem] text-muted">
                        {p.stock == null ? "ไม่จำกัด" : <>เหลือ <b className="text-ink">{rem}</b> จาก {p.stock}</>} · สุ่มได้แล้ว {p.won} · น้ำหนัก {p.weight ?? "ตามที่เหลือ"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <span className={`rounded-md px-2.5 py-1 text-[0.8125rem] font-bold ${rem === 0 ? "bg-red-50 text-red-600" : "bg-orange-50 text-brand"}`}>{rem === 0 ? "หมดแล้ว" : p.active ? `โอกาส ${chance(p).toFixed(1)}%` : "ไม่เข้าสุ่ม"}</span>
                      {p.stock != null && [1, 5, 10].map((n) => <button key={n} disabled={busy} onClick={() => void bump(p, n)} className="rounded-lg border border-line px-2.5 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">+{n}</button>)}
                      <button disabled={busy} onClick={() => void call("PATCH", { id: p.id, active: !p.active }, p.active ? "ปิดใช้งานแล้ว" : "เปิดใช้งานแล้ว")} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">{p.active ? "ปิด" : "เปิด"}</button>
                      <button onClick={() => setEdit({ id: p.id, label: p.label, weight: p.weight == null ? "" : String(p.weight), stock: p.stock == null ? "" : String(p.stock), day: p.day ?? "" })} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">แก้ไข</button>
                      {p.won === 0 && <button onClick={() => void remove(p)} aria-label="ลบ" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-red-600 hover:bg-page"><Icon name="trash" size={16} /></button>}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card p-4 md:p-5">
        <h2 className="mb-3 text-[1rem] font-extrabold md:text-lg">ผู้ที่สุ่มได้รางวัล {winners.length ? `(${winners.length})` : ""}</h2>
        {winners.length ? (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {winners.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[0.9375rem] font-bold">{w.name}</p>
                  <p className="truncate text-[0.8125rem] text-muted">{[w.school, w.code].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-right text-[0.8125rem]"><b className="block">{w.prize}</b><span className="text-muted">สุ่ม {time(w.drawnAt)}</span></span>
                  <span className={`rounded-md px-2 py-0.5 text-[0.8125rem] font-bold ${w.redeemedAt ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{w.redeemedAt ? `ส่งมอบแล้ว ${time(w.redeemedAt)}` : "ยังไม่ส่งมอบ"}</span>
                  <button onClick={() => void voidWinner(w)} aria-label="ยกเลิกรางวัล" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-red-600 hover:bg-page"><Icon name="trash" size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีใครสุ่มได้รางวัล</p>}
      </section>
    </div>
  );
}
