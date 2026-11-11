"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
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
const blank: Form = { label: "", weight: "", stock: "", day: "" };

/**
 * จัดการของรางวัลที่ผู้ใช้สุ่มเอง: วัน (ปฏิทิน) · ชื่อ · จำนวน + น้ำหนักโอกาส (แถวเดียวกัน) · เปิด/ปิด
 * ยอด "สุ่มได้แล้ว" ระบบนับเอง คงเหลือ = จำนวน − สุ่มได้แล้ว จึงเพิ่ม/ลด/แก้ระหว่างแจกได้โดยยอดไม่เพี้ยน
 * โอกาสออกของรางวัลที่สุ่มได้ในวันนั้นรวมกันเป็น 100% · ของหมดแล้วผู้ใช้เห็นข้อความที่แอดมินกรอก
 */
export default function PrizesManager() {
  const [prizes, setPrizes] = useState<Prize[] | null>(null);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [actual, setActual] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Form>(blank);
  const [edit, setEdit] = useState<({ id: string } & Form) | null>(null);
  const [tab, setTab] = useState<string>("now"); // now = วันนี้+ทุกวัน · all · none = ทุกวัน · YYYY-MM-DD
  const [showAdd, setShowAdd] = useState(false);
  const [restock, setRestock] = useState<{ id: string; amount: string; note: string } | null>(null);
  const [log, setLog] = useState<LogRow[]>([]);
  const [logReady, setLogReady] = useState(true);
  const [showLog, setShowLog] = useState(true);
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
  useEffect(() => { void load(); const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 6000); return () => clearInterval(t); }, [load]);

  const day0 = today();
  // วันที่ที่ใช้คิดโอกาส: แท็บวันที่ = วันนั้น · อื่นๆ = วันนี้
  const viewDay = /^\d{4}-\d{2}-\d{2}$/.test(tab) ? tab : day0;
  const live = useCallback((p: Prize) => p.active && (p.day == null || p.day === viewDay) && remaining(p) > 0, [viewDay]);
  const liveToday = useCallback((p: Prize) => p.active && (p.day == null || p.day === day0) && remaining(p) > 0, [day0]);
  // โอกาสออกของแต่ละรางวัล = น้ำหนัก / ผลรวมน้ำหนักของรางวัลที่สุ่มได้ในวันนั้น (รวมกันเป็น 100%)
  const chanceOn = useCallback((p: Prize, d: string) => {
    const ok = (x: Prize) => x.active && (x.day == null || x.day === d) && remaining(x) > 0;
    const total = (prizes ?? []).filter(ok).reduce((n, x) => n + effW(x), 0);
    return ok(p) && total ? (effW(p) / total) * 100 : 0;
  }, [prizes]);
  const chance = (p: Prize) => chanceOn(p, tab === "all" ? (p.day ?? day0) : viewDay); // แท็บ "ทั้งหมด": คิดตามวันของรางวัลนั้น (ของทุกวัน = วันนี้)
  const chanceTotal = (prizes ?? []).some(live) ? 100 : 0;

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
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (await call("POST", parse(form), "เพิ่มของรางวัลแล้ว")) setForm({ ...blank, day: form.day }); };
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
    notify(j.logged === false ? "warn" : "success", `${amount > 0 ? "เติม" : "ลด"} ${p.label} ${amount > 0 ? "+" : ""}${amount} แล้ว (รวม ${j.stock})`, j.logged === false ? "ยังไม่ได้สร้างตารางประวัติ จึงยังไม่ได้จดประวัติ (ดูคำเตือนด้านล่าง)" : undefined);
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
  async function saveMsg() {
    if (await call("POST", { action: "message", text: msg ?? "" }, "บันทึกข้อความแล้ว")) setMsg(null);
  }

  const inp = "min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.9375rem]";
  const totalPlan = shown.filter((p) => p.active && p.stock != null).reduce((n, p) => n + (p.stock ?? 0), 0);
  const noUnlimited = (prizes ?? []).filter(liveToday).length > 0 && !(prizes ?? []).some((p) => p.active && p.stock == null && (p.day == null || p.day === day0));
  const msgText = msg ?? msgServer;

  const row = (p: Prize) => {
    const rem = remaining(p);
    return (
      <li key={p.id} className={`px-3.5 py-3 ${p.active ? "" : "bg-surface-2 opacity-70"}`}>
        {edit?.id === p.id ? (
          <div className="space-y-2">
            <div className="grid gap-2 md:grid-cols-[12rem_1fr]">
              <div className="flex gap-2"><input className={inp} type="date" value={edit.day} onChange={(e) => setEdit({ ...edit, day: e.target.value })} aria-label="วันที่ใช้" />{edit.day && <button className="shrink-0 rounded-xl border border-line px-3 text-[0.8125rem] font-semibold" onClick={() => setEdit({ ...edit, day: "" })}>ล้าง</button>}</div>
              <input className={inp} value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} aria-label="ชื่อรางวัล" />
            </div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-[9rem_9rem_auto_auto]">
              <input className={inp} type="number" min={0} value={edit.stock} onChange={(e) => setEdit({ ...edit, stock: e.target.value })} placeholder="จำนวน (ไม่จำกัด)" aria-label="จำนวน" />
              <input className={inp} type="number" min={1} value={edit.weight} onChange={(e) => setEdit({ ...edit, weight: e.target.value })} placeholder="น้ำหนัก (ตามที่เหลือ)" aria-label="น้ำหนักโอกาส" />
              <button className="btn !min-h-11 !px-4" disabled={busy} onClick={async () => { if (await call("PATCH", { id: p.id, ...parse(edit) }, "บันทึกแล้ว")) setEdit(null); }}>บันทึก</button>
              <button className="btn btn-ghost !min-h-11 !px-4" onClick={() => setEdit(null)}>ยกเลิก</button>
            </div>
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
              {p.stock != null && <button disabled={busy} onClick={() => setRestock(restock?.id === p.id ? null : { id: p.id, amount: "", note: "" })} className="rounded-lg border border-orange-300 bg-orange-50 px-3 py-1.5 text-[0.8125rem] font-bold text-brand hover:bg-orange-100">+ เติมจำนวน</button>}
              <button disabled={busy} onClick={() => void call("PATCH", { id: p.id, active: !p.active }, p.active ? "ปิดใช้งานแล้ว" : "เปิดใช้งานแล้ว")} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">{p.active ? "ปิด" : "เปิด"}</button>
              <button onClick={() => setEdit({ id: p.id, label: p.label, weight: p.weight == null ? "" : String(p.weight), stock: p.stock == null ? "" : String(p.stock), day: p.day ?? "" })} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">แก้ไข</button>
              {p.won === 0 && <button onClick={() => void remove(p)} aria-label="ลบ" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-red-600 hover:bg-page"><Icon name="trash" size={16} /></button>}
            </div>
          </div>
        )}
        {restock?.id === p.id && edit?.id !== p.id && (
          <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50/60 p-3">
            <p className="mb-2 text-[0.8125rem] font-semibold text-muted">เติมจำนวน “{p.label}” ({dayLabel(p.day)}) · ตอนนี้มี {p.stock} ชิ้น เหลือ {rem} ชิ้น · ระบบจดไว้ว่าเติมวันไหน เวลาไหน เท่าไหร่</p>
            <div className="flex flex-wrap items-center gap-2">
              <input autoFocus type="number" value={restock.amount} onChange={(e) => setRestock({ ...restock, amount: e.target.value })} placeholder="จำนวนที่เติม" className={`${inp} !w-36`} aria-label="จำนวนที่เติม" />
              {[1, 5, 10, 50].map((n) => <button key={n} type="button" onClick={() => setRestock({ ...restock, amount: String((Number(restock.amount) || 0) + n) })} className="rounded-lg border border-line bg-white px-2.5 py-2 text-[0.8125rem] font-semibold hover:bg-page">+{n}</button>)}
              <input value={restock.note} maxLength={200} onChange={(e) => setRestock({ ...restock, note: e.target.value })} placeholder="หมายเหตุ (ไม่บังคับ)" className={`${inp} min-w-0 flex-1`} aria-label="หมายเหตุ" />
              <button disabled={busy || !restock.amount} onClick={() => void doRestock(p)} className="btn !min-h-11 !px-5">บันทึกการเติม</button>
              <button onClick={() => setRestock(null)} className="btn btn-ghost !min-h-11 !px-4">ยกเลิก</button>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-4">
      {error && <div className="card border-amber-300 p-4 text-[0.875rem] text-amber-800">{error}</div>}

      <section className="card p-4 md:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[1rem] font-extrabold md:text-lg">ของรางวัล</h2>
          <button onClick={() => setShowAdd((v) => !v)} className="btn !min-h-11 !px-5 !text-[0.9375rem]">{showAdd ? "ปิดฟอร์ม" : "+ เพิ่มของรางวัล"}</button>
        </div>
        {showAdd && <div className="mt-3">
        <div className="mb-3 space-y-0.5 text-[0.8125rem] leading-snug text-muted">
          <p><b className="text-ink">จำนวน</b> = ชิ้นที่เตรียมไว้ (เว้นว่าง = ไม่จำกัด ใช้เป็นรางวัลปลอบใจ)</p>
          <p><b className="text-ink">น้ำหนักโอกาส</b> เว้นว่าง = ตามจำนวนที่เหลือ</p>
          <p>ใส่ของแต่ละวันแยกกันได้ (จำนวนวันที่ 12 กับ 13 ไม่เท่ากัน)</p>
        </div>
        <form onSubmit={add} className="space-y-3">
          <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
            <label className="block text-[0.875rem] font-bold">วันที่ใช้
              <div className="mt-1 flex gap-2">
                <input className={`${inp} font-normal`} type="date" value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })} />
                {form.day && <button type="button" onClick={() => setForm({ ...form, day: "" })} className="shrink-0 rounded-xl border border-line px-3 text-[0.8125rem] font-semibold">ล้าง</button>}
              </div>
              <span className="mt-1 block text-[0.75rem] font-normal text-muted">{form.day ? dayLabel(form.day) : "ไม่เลือก = ทุกวัน"}</span>
            </label>
            <label className="block text-[0.875rem] font-bold">ชื่อรางวัล<input className={`${inp} mt-1 font-normal`} value={form.label} maxLength={80} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="เช่น แฟ้ม" /></label>
          </div>
          <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-[10rem_10rem_auto]">
            <label className="block text-[0.875rem] font-bold">จำนวน<input className={`${inp} mt-1 font-normal`} type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="ไม่จำกัด" /></label>
            <label className="block text-[0.875rem] font-bold">น้ำหนักโอกาส<input className={`${inp} mt-1 font-normal`} type="number" min={1} value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} placeholder="ตามที่เหลือ" /></label>
            <button disabled={busy || !form.label.trim()} className="btn !min-h-11 col-span-2 md:col-span-1">บันทึกของรางวัล</button>
          </div>
        </form>
        </div>}
        {!showAdd && <p className="mt-1 text-[0.8125rem] text-muted">กด “+ เพิ่มของรางวัล” เพื่อเพิ่มรายการใหม่ · เติมจำนวนของเดิมกด “+ เติมจำนวน” ที่รายการนั้น (ระบบจดประวัติการเติมให้)</p>}
      </section>

      <section className="card p-4 md:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[1rem] font-extrabold md:text-lg">รายการของรางวัล {prizes ? `(${shown.length})` : ""}</h2>
          {prizes && prizes.length > 0 && <span className="text-[0.8125rem] text-muted">แผนรวม {totalPlan.toLocaleString("th-TH")} ชิ้น · สุ่มได้แล้ว {shown.reduce((n, p) => n + p.won, 0).toLocaleString("th-TH")}</span>}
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
        {prizes && shown.length === 0 && !error && <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีของรางวัลในหมวดนี้ · เมื่อยังไม่เพิ่มเลย ระบบใช้ตั๋วของที่ระลึกแบบเดิม (เจ้าหน้าที่กดปุ่มแดง) เพิ่มรางวัลแล้วตั๋วจะกลายเป็นปุ่ม “สุ่มรางวัล”</p>}
        {groups.map((g) => (
          <div key={g.key || "_"} className={tab === "all" ? "mt-4 border-t-2 border-line pt-3 first:mt-0 first:border-t-0 first:pt-0" : ""}>
            {tab === "all" && <h3 className="mb-2 text-[0.9375rem] font-extrabold text-brand">{g.title} <span className="font-semibold text-muted">· {g.items.length} รายการ</span></h3>}
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
              {g.items.map((p) => row(p))}
            </ul>
          </div>
        ))}
        {prizes && prizes.length > 0 && (
          <p className="mt-3 text-right text-[0.875rem] font-bold">
            โอกาสรวมของรางวัลที่สุ่มได้ ({viewDay === day0 ? "วันนี้" : dayLabel(viewDay)}) <span className={chanceTotal ? "text-emerald-600" : "text-red-600"}>{chanceTotal ? "100%" : "0% (ไม่มีของให้สุ่ม)"}</span>
          </p>
        )}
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
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {log.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[0.9375rem] font-bold">{l.label}</p>
                      <p className="text-[0.8125rem] text-muted">{when(l.created_at)}{l.note ? ` · ${l.note}` : ""}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`text-[1rem] font-extrabold ${l.delta > 0 ? "text-emerald-600" : "text-red-600"}`}>{l.delta > 0 ? "+" : ""}{l.delta.toLocaleString("th-TH")}</p>
                      {l.stock_after != null && <p className="text-[0.75rem] text-muted">รวมเป็น {l.stock_after.toLocaleString("th-TH")}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : logReady ? <p className="py-6 text-center text-[0.875rem] text-muted">ยังไม่มีประวัติ (จดตั้งแต่เติมจำนวนครั้งแรกหลังจากนี้)</p> : null}
          </div>
        )}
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
