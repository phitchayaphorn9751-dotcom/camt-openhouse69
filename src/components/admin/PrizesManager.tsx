"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import WinnersExport from "@/components/admin/WinnersExport";
import Icon from "@/components/admin/Icon";
import { confirmDialog, notify } from "@/lib/toast";

type Prize = { id: string; label: string; weight: number | null; stock: number | null; won: number; day: string | null; active: boolean };
type Winner = { id: string; code: string; name: string; school: string | null; prize: string; prizeId: string; drawnAt: string; redeemedAt: string | null };
type Form = { label: string; weight: string; stock: string; day: string };
type LogRow = { id: string; prize_id: string | null; label: string; delta: number; stock_after: number | null; note: string | null; created_at: string };
const dayLabel = (d: string | null) => (d == null ? "ทุกวัน" : new Date(`${d}T00:00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short" }));
const when = (iso: string) => new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
const remaining = (p: Prize) => (p.stock == null ? Infinity : Math.max(p.stock - p.won, 0));
const effW = (p: Prize) => p.weight ?? (p.stock == null ? 1 : remaining(p));
/** สีกรอบ "เหลือ x/y": เขียว = ปกติ · เหลือง = เหลือไม่เกิน 10% ของจำนวนเต็ม · แดง = หมด · เทา = ไม่จำกัดจำนวน */
const stockTone = (p: Prize) => {
  if (p.stock == null) return "border-line bg-surface-2 text-ink";
  const rem = remaining(p);
  if (rem === 0) return "border-red-300 bg-red-50 text-red-600";
  if (rem <= p.stock * 0.1) return "border-amber-300 bg-amber-50 text-amber-700";
  return "border-emerald-300 bg-emerald-50 text-emerald-700";
};
const blank: Form = { label: "", weight: "", stock: "", day: "" };

/** หน้าต่างป๊อปอัป: กดพื้นหลังหรือ Esc เพื่อปิด */
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 sm:items-center" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-2xl">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-[1.125rem] font-extrabold leading-snug">{title}</h3>
          <button onClick={onClose} aria-label="ปิด" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line hover:bg-page"><Icon name="close" size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * จัดการของรางวัลที่ผู้ใช้สุ่มเอง: ปุ่ม "+ เพิ่มของรางวัล" (ป๊อปอัป) · รายการ: ชื่อ เหลือ/ทั้งหมด โอกาส% สวิตช์เปิด-ปิด ปุ่ม + เติมจำนวน / ปากกาแก้ชื่อ / ถังขยะ (ป๊อปอัปทั้งหมด)
 * ยอด "สุ่มได้แล้ว" ระบบนับเอง คงเหลือ = จำนวน − สุ่มได้แล้ว · เติมจำนวนจดประวัติ วัน-เวลา-จำนวน · แก้จำนวนต้องผ่าน "เติมจำนวน" เท่านั้น
 */
export default function PrizesManager() {
  const [prizes, setPrizes] = useState<Prize[] | null>(null);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [actual, setActual] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Form>(blank);
  const [showAdd, setShowAdd] = useState(false);
  const [edit, setEdit] = useState<{ id: string; label: string } | null>(null);
  const [restock, setRestock] = useState<{ id: string; amount: string; note: string } | null>(null);
  const [log, setLog] = useState<LogRow[]>([]);
  const [logReady, setLogReady] = useState(true);
  const [showLog, setShowLog] = useState(true);
  const [tab, setTab] = useState<string>("now"); // now = วันนี้+ทุกวัน · all · YYYY-MM-DD
  const [msg, setMsg] = useState<string | null>(null); // ข้อความเมื่อของหมด (null = ยังไม่แก้ ใช้ค่าจากเซิร์ฟเวอร์)
  const [msgServer, setMsgServer] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/prizes", { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error();
      setPrizes(j.prizes ?? []); setWinners(j.winners ?? []); setActual(j.actual ?? {}); setError(j.error ?? ""); setLog(j.log ?? []); setLogReady(j.logReady !== false);
      if (typeof j.soldOutMessage === "string") setMsgServer(j.soldOutMessage);
    } catch { setPrizes([]); setError("โหลดไม่สำเร็จ"); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); const t = setInterval(() => { if (document.visibilityState === "visible" && !showAdd && !edit && !restock) void load(); }, 6000); return () => clearInterval(t); }, [load, showAdd, edit, restock]);

  const day0 = today();
  // วันที่ที่ใช้คิดโอกาส: แท็บวันที่ = วันนั้น · อื่นๆ = วันนี้
  const viewDay = /^\d{4}-\d{2}-\d{2}$/.test(tab) ? tab : day0;
  const liveToday = useCallback((p: Prize) => p.active && (p.day == null || p.day === day0) && remaining(p) > 0, [day0]);
  // โอกาสออกของแต่ละรางวัล = น้ำหนัก / ผลรวมน้ำหนักของรางวัลที่สุ่มได้ในวันนั้น (รวมกันเป็น 100%)
  const chanceOn = useCallback((p: Prize, d: string) => {
    const ok = (x: Prize) => x.active && (x.day == null || x.day === d) && remaining(x) > 0;
    const total = (prizes ?? []).filter(ok).reduce((n, x) => n + effW(x), 0);
    return ok(p) && total ? (effW(p) / total) * 100 : 0;
  }, [prizes]);
  const chance = (p: Prize) => chanceOn(p, tab === "all" ? (p.day ?? day0) : viewDay); // แท็บ "ทั้งหมด": คิดตามวันของรางวัลนั้น (ของทุกวัน = วันนี้)

  const dayTabs = useMemo(() => {
    const days = [...new Set((prizes ?? []).map((p) => p.day).filter((d): d is string => !!d))].sort();
    return [["now", "วันนี้"], ...days.map((d) => [d, dayLabel(d)]), ["all", "ทั้งหมด"]] as [string, string][];
  }, [prizes]);
  // วันนี้/วันที่เลือก = ของวันนั้น + ของ "ทุกวัน" · ทั้งหมด = ทุกรายการ แยกเป็นช่วงตามวัน
  const shown = (prizes ?? []).filter((p) => tab === "all" ? true : p.day == null || p.day === (tab === "now" ? day0 : tab));
  const groups = useMemo(() => {
    if (tab !== "all") return [{ key: "", title: "", items: shown }];
    const keys = [...new Set(shown.map((p) => p.day ?? ""))].sort((a, b) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)));
    return keys.map((k) => ({ key: k, title: k ? dayLabel(k) : "ทุกวัน", items: shown.filter((p) => (p.day ?? "") === k) }));
  }, [shown, tab]);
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
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (await call("POST", parse(form), "เพิ่มของรางวัลแล้ว")) { setForm({ ...blank, day: form.day }); setShowAdd(false); } };
  /** เติมจำนวน (หรือลดด้วยเลขติดลบ) พร้อมจดประวัติ วัน-เวลา-จำนวน */
  async function doRestock(p: Prize) {
    if (!restock) return;
    const amount = Number(restock.amount);
    if (!Number.isInteger(amount) || amount === 0) { notify("warn", "ใส่จำนวนที่จะเติม", "เป็นเลขเต็ม เช่น 10 (ติดลบ = ลดจำนวน)"); return; }
    setBusy(true);
    const r = await fetch("/api/admin/prizes", { method: "POST", body: JSON.stringify({ action: "restock", id: p.id, amount, note: restock.note }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { notify("error", "เติมจำนวนไม่สำเร็จ", j.error); return; }
    notify(j.logged === false ? "warn" : "success", `${amount > 0 ? "เติม" : "ลด"} ${p.label} ${amount > 0 ? "+" : ""}${amount} แล้ว (รวม ${j.stock})`, j.logged === false ? "ยังไม่ได้สร้างตารางประวัติ จึงยังไม่ได้จดประวัติ" : undefined);
    setRestock(null); await load();
  }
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
  async function saveMsg() { if (await call("POST", { action: "message", text: msg ?? "" }, "บันทึกข้อความแล้ว")) setMsg(null); }

  const inp = "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.9375rem]";
  const iconBtn = "grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface hover:bg-page";
  const noUnlimited = (prizes ?? []).filter(liveToday).length > 0 && !(prizes ?? []).some((p) => p.active && p.stock == null && (p.day == null || p.day === day0));
  const msgText = msg ?? msgServer;
  const restockPrize = restock ? (prizes ?? []).find((p) => p.id === restock.id) : undefined;

  const row = (p: Prize) => {
    const rem = remaining(p);
    return (
      <li key={p.id} className={`px-3.5 py-2.5 ${p.active ? "" : "bg-surface-2 opacity-80"}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="min-w-0 max-w-full break-words text-[0.9375rem] font-bold leading-snug">{p.label}</p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className={`rounded-md border px-2 py-0.5 text-[0.8125rem] font-bold ${stockTone(p)}`}>
                {p.stock == null ? `ไม่จำกัด · แจกแล้ว ${p.won.toLocaleString("th-TH")}` : `เหลือ ${rem.toLocaleString("th-TH")}/${p.stock.toLocaleString("th-TH")}`}
              </span>
              <span className={`rounded-md px-2 py-0.5 text-[0.8125rem] font-semibold ${rem === 0 ? "bg-red-50 text-red-600" : p.active ? "bg-orange-50 text-brand" : "bg-slate-100 text-slate-500"}`}>{rem === 0 ? "หมดแล้ว" : p.active ? `โอกาส ${chance(p).toFixed(1)}%` : "ปิดอยู่"}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button role="switch" aria-checked={p.active} aria-label={p.active ? "ปิดใช้งานรางวัลนี้" : "เปิดใช้งานรางวัลนี้"} disabled={busy}
              onClick={() => void call("PATCH", { id: p.id, active: !p.active }, p.active ? "ปิดรางวัลแล้ว" : "เปิดรางวัลแล้ว")}
              className={`relative mr-1 h-6 w-10 rounded-full transition-colors ${p.active ? "bg-brand" : "bg-slate-300"}`}>
              <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${p.active ? "translate-x-4" : ""}`} />
            </button>
            {/* ช่องละ 36px ตายตัว ปุ่มอยู่ตำแหน่งเดิมทุกแถว (ไม่มีปุ่ม = ช่องว่าง) */}
            <span className="h-9 w-9">{p.stock != null && <button onClick={() => setRestock({ id: p.id, amount: "", note: "" })} aria-label="เติมจำนวน" title="เติมจำนวน" className={`${iconBtn} !border-orange-300 !bg-orange-50 text-brand hover:!bg-orange-100`}><Icon name="plus" size={18} /></button>}</span>
            <span className="h-9 w-9"><button onClick={() => setEdit({ id: p.id, label: p.label })} aria-label="แก้ไขชื่อ" title="แก้ไขชื่อ" className={iconBtn}><Icon name="pen" size={16} /></button></span>
            <span className="h-9 w-9">{p.won === 0 && <button onClick={() => void remove(p)} aria-label="ลบ" title="ลบ" className={`${iconBtn} text-red-600`}><Icon name="trash" size={16} /></button>}</span>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      {error && <div className="card border-amber-300 p-4 text-[0.875rem] text-amber-800">{error}</div>}

      <div className="flex justify-end">
        <button onClick={() => setShowAdd(true)} className="btn !min-h-11 !px-5 !text-[0.9375rem]">+ เพิ่มของรางวัล</button>
      </div>

      <section className="card p-4 md:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1rem] font-extrabold md:text-lg">รายการของรางวัล {prizes ? `(${shown.length})` : ""}</h2>
        </div>
        <div className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
          {dayTabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-[10px] border px-3 py-1.5 text-[0.8125rem] font-semibold ${tab === k ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}>{l}</button>)}
        </div>
        {drift.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-800">
            <span>ยอด “สุ่มได้แล้ว” ไม่ตรงกับรายชื่อผู้ได้รางวัลจริง {drift.length} รายการ ({drift.map((p) => `${p.label}: ตัวนับ ${p.won} / จริง ${actual[p.id] ?? 0}`).join(" · ")})</span>
            <button onClick={() => void recount()} className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-bold">นับใหม่ให้ตรง</button>
          </div>
        )}
        {noUnlimited && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-800">วันนี้ยังไม่มีรางวัลแบบไม่จำกัดจำนวน เมื่อของหมด คนที่กดสุ่มทีหลังจะเห็นข้อความด้านล่าง (“ข้อความเมื่อของรางวัลหมด”)</p>}
        {prizes && shown.length === 0 && !error && <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีของรางวัลในหมวดนี้ · กด “+ เพิ่มของรางวัล” · ถ้ายังไม่เพิ่มเลย ระบบใช้ตั๋วของที่ระลึกแบบเดิม (เจ้าหน้าที่กดปุ่มแดง)</p>}
        <div className="max-h-[39rem] overflow-y-auto pr-0.5">
        {groups.map((g) => (
          <div key={g.key || "_"} className={tab === "all" ? "mt-4 border-t-2 border-line pt-3 first:mt-0 first:border-t-0 first:pt-0" : ""}>
            {tab === "all" && <h3 className="mb-2 text-[0.9375rem] font-extrabold text-brand">{g.title} <span className="font-semibold text-muted">· {g.items.length} รายการ</span></h3>}
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {g.items.map((p) => row(p))}
            </ul>
          </div>
        ))}
        </div>
      </section>

      <section className="card p-4 md:p-5">
        <h2 className="mb-1 text-[1rem] font-extrabold md:text-lg">ข้อความเมื่อของรางวัลหมด</h2>
        <p className="mb-3 text-[0.8125rem] leading-snug text-muted">ผู้ใช้ที่มาสุ่มตอนของหมดจะเห็นข้อความนี้บนตั๋วแทนปุ่มสุ่ม (ขึ้นบรรทัดใหม่ได้) เว้นว่างแล้วบันทึก = ใช้ข้อความตั้งต้น</p>
        <textarea className={`${inp} !h-auto py-2`} rows={3} maxLength={400} value={msgText} onChange={(e) => setMsg(e.target.value)} placeholder="เช่น ของรางวัลหมดแล้ว ขอบคุณที่มาร่วมงาน ติดต่อรับของที่ระลึกได้ที่จุดประชาสัมพันธ์" />
        <div className="mt-2 flex items-center gap-3">
          <button onClick={() => void saveMsg()} disabled={busy || msg == null || msg === msgServer} className="btn !min-h-11 !px-5">บันทึกข้อความ</button>
          {msg != null && msg !== msgServer && <span className="text-[0.8125rem] text-amber-700">ยังไม่ได้บันทึก</span>}
        </div>
      </section>

      <section className="card p-4 md:p-5">
        <button onClick={() => setShowLog((v) => !v)} className="flex w-full items-center justify-between text-left">
          <h2 className="text-[1rem] font-extrabold md:text-lg">ประวัติการเติมของ {log.length ? `(${log.length})` : ""}</h2>
          <span className="text-[0.8125rem] font-semibold text-brand">{showLog ? "ซ่อน" : "ดู"}</span>
        </button>
        {showLog && (
          <div className="mt-3">
            {!logReady && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[0.8125rem] text-amber-800">ยังไม่ได้สร้างตารางประวัติ (รันไฟล์ SQL <code>0008_prize_stock_log.sql</code> ใน Supabase) ระบบยังเติมจำนวนได้ แต่ยังไม่จดประวัติ</p>}
            {log.length ? (
              <div className="max-h-[27rem] overflow-auto rounded-xl border border-line">
                <table className="w-full min-w-[34rem] border-collapse text-[0.875rem]">
                  <thead className="sticky top-0 z-10 bg-surface-2 text-[0.8125rem] font-bold text-muted">
                    <tr>
                      <th className="px-3.5 py-2.5 text-left">วัน-เวลาที่เติม</th>
                      <th className="px-3.5 py-2.5 text-left">ของรางวัล</th>
                      <th className="px-3.5 py-2.5 text-right">จำนวน</th>
                      <th className="px-3.5 py-2.5 text-right">รวมเป็น</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {log.map((l) => (
                      <tr key={l.id}>
                        <td className="whitespace-nowrap px-3.5 py-2.5">{when(l.created_at)}</td>
                        <td className="px-3.5 py-2.5 font-bold">{l.label}{l.note ? <span className="ml-1.5 text-[0.75rem] font-normal text-muted">{l.note}</span> : null}</td>
                        <td className={`whitespace-nowrap px-3.5 py-2.5 text-right font-extrabold ${l.delta > 0 ? "text-emerald-600" : "text-red-600"}`}>{l.delta > 0 ? "+" : ""}{l.delta.toLocaleString("th-TH")}</td>
                        <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                          {l.stock_after != null ? <><span className="text-muted">{(l.stock_after - l.delta).toLocaleString("th-TH")}</span> <span className="text-muted">→</span> <b>{l.stock_after.toLocaleString("th-TH")}</b></> : "–"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : logReady ? <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีประวัติ (จดตั้งแต่เติมจำนวนครั้งแรกหลังจากนี้)</p> : null}
          </div>
        )}
      </section>

      <section className="card p-4 md:p-5">
        <h2 className="mb-3 text-[1rem] font-extrabold md:text-lg">ผู้ที่สุ่มได้รางวัล {winners.length ? `(${winners.length})` : ""}</h2>
        <WinnersExport winners={winners} />
        {winners.length ? (
          <ul className="max-h-[35rem] divide-y divide-line overflow-y-auto rounded-xl border border-line">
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

      {/* ป๊อปอัป: เพิ่มของรางวัล */}
      {showAdd && (
        <Modal title="เพิ่มของรางวัล" onClose={() => setShowAdd(false)}>
          <div className="mb-3 space-y-0.5 text-[0.8125rem] leading-snug text-muted">
            <p><b className="text-ink">จำนวน</b> = ชิ้นที่เตรียมไว้ (เว้นว่าง = ไม่จำกัด ใช้เป็นรางวัลปลอบใจ)</p>
            <p><b className="text-ink">น้ำหนักโอกาส</b> เว้นว่าง = ตามจำนวนที่เหลือ</p>
            <p>ใส่ของแต่ละวันแยกกันได้ (จำนวนวันที่ 12 กับ 13 ไม่เท่ากัน)</p>
          </div>
          <form onSubmit={add} className="space-y-3">
            <label className="block text-[0.875rem] font-bold">วันที่ใช้
              <div className="mt-1 flex gap-2">
                <input className={`${inp} font-normal`} type="date" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
                {form.day && <button type="button" onClick={() => setForm({ ...form, day: "" })} className="shrink-0 rounded-xl border border-line px-3 text-[0.8125rem] font-semibold">ล้าง</button>}
              </div>
              <span className="mt-1 block text-[0.75rem] font-normal text-muted">{form.day ? dayLabel(form.day) : "ไม่เลือก = ทุกวัน"}</span>
            </label>
            <label className="block text-[0.875rem] font-bold">ชื่อรางวัล<input className={`${inp} mt-1 font-normal`} value={form.label} maxLength={80} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="เช่น แฟ้ม" autoFocus /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-[0.875rem] font-bold">จำนวน<input className={`${inp} mt-1 font-normal`} type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="ไม่จำกัด" /></label>
              <label className="block text-[0.875rem] font-bold">น้ำหนักโอกาส<input className={`${inp} mt-1 font-normal`} type="number" min={1} value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="ตามที่เหลือ" /></label>
            </div>
            <div className="flex gap-2 pt-1">
              <button disabled={busy || !form.label.trim()} className="btn !min-h-11 flex-1">บันทึกของรางวัล</button>
              <button type="button" onClick={() => setShowAdd(false)} className="btn btn-ghost !min-h-11 !px-5">ยกเลิก</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ป๊อปอัป: เติมจำนวน (จดประวัติ วัน-เวลา-จำนวน) */}
      {restock && restockPrize && (
        <Modal title={`เติมจำนวน: ${restockPrize.label}`} onClose={() => setRestock(null)}>
          <p className="mb-3 text-[0.875rem] text-muted">ตอนนี้เตรียมไว้ <b className="text-ink">{restockPrize.stock}</b> ชิ้น · เหลือ <b className="text-ink">{remaining(restockPrize)}</b> ชิ้น · ระบบจดไว้ว่าเติมวันไหน เวลาไหน เท่าไหร่</p>
          <label className="block text-[0.875rem] font-bold">จำนวนที่เติม
            <input autoFocus type="number" value={restock.amount} onChange={(e) => setRestock({ ...restock, amount: e.target.value })} placeholder="เช่น 10 (ติดลบ = ลดจำนวน)" className={`${inp} mt-1 font-normal`} />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {[1, 5, 10, 50].map((n) => <button key={n} type="button" onClick={() => setRestock({ ...restock, amount: String((Number(restock.amount) || 0) + n) })} className="rounded-lg border border-line px-3 py-2 text-[0.875rem] font-semibold hover:bg-page">+{n}</button>)}
          </div>
          <label className="mt-3 block text-[0.875rem] font-bold">หมายเหตุ (ไม่บังคับ)
            <input value={restock.note} maxLength={200} onChange={(e) => setRestock({ ...restock, note: e.target.value })} placeholder="เช่น ได้รับของเพิ่มจากผู้สนับสนุน" className={`${inp} mt-1 font-normal`} />
          </label>
          <div className="mt-4 flex gap-2">
            <button disabled={busy || !restock.amount} onClick={() => void doRestock(restockPrize)} className="btn !min-h-11 flex-1">บันทึกการเติม</button>
            <button onClick={() => setRestock(null)} className="btn btn-ghost !min-h-11 !px-5">ยกเลิก</button>
          </div>
        </Modal>
      )}

      {/* ป๊อปอัป: แก้ไขชื่อ (แก้จำนวนไม่ได้ ต้องใช้ปุ่มเติมจำนวน) */}
      {edit && (
        <Modal title="แก้ไขชื่อของรางวัล" onClose={() => setEdit(null)}>
          <label className="block text-[0.875rem] font-bold">ชื่อรางวัล
            <input autoFocus className={`${inp} mt-1 font-normal`} value={edit.label} maxLength={80} onChange={(e) => setEdit({ ...edit, label: e.target.value })} />
          </label>
          <p className="mt-2 text-[0.8125rem] text-muted">แก้ได้เฉพาะชื่อ ถ้าจะเพิ่ม/ลดจำนวน ใช้ปุ่ม + เติมจำนวน (ระบบจดประวัติให้)</p>
          <div className="mt-4 flex gap-2">
            <button disabled={busy || !edit.label.trim()} onClick={async () => { if (await call("PATCH", { id: edit.id, label: edit.label.trim() }, "แก้ไขชื่อแล้ว")) setEdit(null); }} className="btn !min-h-11 flex-1">บันทึก</button>
            <button onClick={() => setEdit(null)} className="btn btn-ghost !min-h-11 !px-5">ยกเลิก</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
