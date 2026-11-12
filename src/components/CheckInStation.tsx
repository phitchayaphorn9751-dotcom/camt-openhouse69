"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import PopupCard from "@/components/PopupCard";
import { dayPeriod } from "@/lib/slot";
import { confirmDialog, notify } from "@/lib/toast";

type GroupTag = { label: string; color: string };
type Ok = { status: "ok" | "duplicate"; name: string; code: string; school: string | null; source: string; at: string; slot: string | null; slotKey: string | null; groups?: GroupTag[] };
type Res = Ok | { status: "wronggroup"; name: string; code: string; school: string | null; groups: GroupTag[] } | { status: "invalid" | "notfound" };
type Person = { id: string; code: string; name: string; phone: string | null; school: string | null; source: string; checkedInAt: string | null };
type Hist = { checked_in_at: string; method: string; station: string | null; participants: { name: string; school: string | null; source: string } | { name: string; school: string | null; source: string }[] | null };
type SlotOpt = { key: string; label: string; count: number; level: "all" | "day" | "period" };
type SlotPerson = { key: string; name: string; school: string | null; source: string; at: string };
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const dayShort = (d: string) => { const [, m, da] = d.split("-").map(Number); return `${da} ${MONTHS[m - 1]}`; };
type Last = { type: "success" | "warning" | "error"; msg: string; name?: string; school?: string | null; note?: string; chips: string[]; warn?: string; code?: string; groups?: GroupTag[] };

const todayBkk = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
const time = (iso: string) =>
  iso ? new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "";

/** เสียงแจ้งผลสแกน (สำเร็จ/เตือน/ผิดพลาด) */
function playSound(type: "success" | "error" | "warning") {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    if (type === "success") { osc.type = "sine"; osc.frequency.setValueAtTime(1200, ctx.currentTime); gain.gain.setValueAtTime(0.5, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.1); }
    else if (type === "error") { osc.type = "sawtooth"; osc.frequency.setValueAtTime(150, ctx.currentTime); gain.gain.setValueAtTime(0.5, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.4); }
    else { osc.type = "square"; osc.frequency.setValueAtTime(300, ctx.currentTime); gain.gain.setValueAtTime(0.2, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.2); }
  } catch {}
}

const REGION_ID = "qr-reader-region";

/** จุดเช็คอิน: ค้นหาด้วยชื่อ / กรอกหรือยิงรหัส / สแกนด้วยกล้อง + ประวัติเช็คอินวันนี้ (อัปเดตอัตโนมัติ) */
export default function CheckInStation({ initial, groups = [] }: { initial?: { rows: Hist[]; total: number; morning: number; afternoon: number }; groups?: { id: string; label: string; color: string }[] }) {
  const router = useRouter();
  const [last, setLast] = useState<Last | null>(null);
  const [popup, setPopup] = useState(false);
  const [camOpen, setCamOpen] = useState(false);
  const [camErr, setCamErr] = useState("");
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Person[]>([]);
  const [doneFor, setDoneFor] = useState("");
  const [hist, setHist] = useState<Hist[]>(initial?.rows ?? []);
  const [total, setTotal] = useState(initial?.total ?? 0);
  const [split, setSplit] = useState({ morning: initial?.morning ?? 0, afternoon: initial?.afternoon ?? 0 });
  const hadInitial = useRef(!!initial);
  const [scope, setScope] = useState(""); // "" = รับทุกกลุ่ม
  const scopeRef = useRef("");
  useEffect(() => { // จำกลุ่มที่เลือกไว้ในเครื่องนี้ (ไม่ต้องเลือกใหม่ทุกครั้งที่เปิดหน้า)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { const v = localStorage.getItem("oh_scan_scope") ?? ""; if (v && groups.some((g) => g.id === v)) { setScope(v); scopeRef.current = v; } } catch {}
  }, [groups]);
  function pickScope(v: string) {
    setScope(v); scopeRef.current = v;
    try { localStorage.setItem("oh_scan_scope", v); } catch {}
    setSlotSel(""); setSlotRows(null); setFound([]); setDoneFor("");
    void loadHist();
  }
  const busy = useRef(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const codeInput = useRef<HTMLInputElement>(null);

  const loadHist = useCallback(async () => {
    try {
      const r = await fetch(`/api/checkin?limit=20${scopeRef.current ? `&scope=${scopeRef.current}` : ""}`);
      if (r.status === 401) { router.replace("/login?next=/scan"); return; }
      const j = await r.json();
      setHist(j.rows ?? []); setTotal(j.total ?? 0); setSplit({ morning: j.morning ?? 0, afternoon: j.afternoon ?? 0 });
    } catch {}
  }, [router]);

  useEffect(() => {
    if (!hadInitial.current) loadHist();
    const t = setInterval(loadHist, 8000);
    return () => clearInterval(t);
  }, [loadHist]);

  // เลือกดูตามวัน/ช่วงเช้า-บ่าย: ตัวเลือกมาจากข้อมูลเช็คอินจริง (ช่วงที่ยังไม่มีคนเช็คอินจะไม่ขึ้น)
  const [slotSel, setSlotSel] = useState("");
  const [slotOpts, setSlotOpts] = useState<SlotOpt[]>([]);
  const [slotRows, setSlotRows] = useState<SlotPerson[] | null>(null);
  const loadSlots = useCallback(async (sel: string, sc: string) => {
    try {
      const r = await fetch(`/api/checkin/slots?slot=${encodeURIComponent(sel)}${sc ? `&scope=${sc}` : ""}`, { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      setSlotOpts(((j.slots ?? []) as SlotOpt[]).filter((o) => o.level !== "all" && o.count > 0));
      setSlotRows(sel ? (j.people ?? []) : null);
    } catch {}
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadSlots(slotSel, scope); const t = setInterval(() => { if (document.visibilityState === "visible") void loadSlots(slotSel, scope); }, 8000); return () => clearInterval(t); }, [loadSlots, slotSel, scope]);
  function pickSlot(v: string) { setSlotSel(v); if (!v) setSlotRows(null); }
  const slotLabel = (o: SlotOpt) => (o.level === "day" ? `${dayShort(o.key.slice(4))} · ทั้งวัน` : `${dayShort(o.key.split("|")[0])} · ${o.key.split("|")[1]}`);
  const rows = slotSel && slotRows
    ? slotRows.map((x) => ({ key: x.key, at: x.at, name: x.name, school: x.school, source: x.source, method: "" }))
    : hist.map((h, i) => { const p = Array.isArray(h.participants) ? h.participants[0] : h.participants; return { key: String(i), at: h.checked_in_at, name: p?.name ?? "-", school: p?.school ?? null, source: p?.source ?? "", method: h.method }; });
  const rowTotal = slotSel ? (slotOpts.find((o) => o.key === slotSel)?.count ?? rows.length) : total;

  const post = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch("/api/checkin", { method: "POST", body: JSON.stringify(scopeRef.current ? { ...body, scopeGroup: scopeRef.current } : body) });
    if (r.status === 401) { router.replace("/login?next=/scan"); return null; }
    if (!r.ok) { const e = await r.json().catch(() => ({})); notify("error", "เช็คอินไม่สำเร็จ", e.error); return null; }
    return (await r.json()) as Res;
  }, [router]);

  /** แปลงผลจาก API เป็นผลที่แสดง: สำเร็จ = การ์ดเขียวหน้าจอ / ซ้ำ-ผิด = pop-up กลางจอ */
  const showResult = useCallback((j: Res) => {
    let r: Last;
    if (j.status === "ok" || j.status === "duplicate") {
      const chips = [dayPeriod(j.at) === "เช้า" ? "เช็คอินช่วงเช้า" : "เช็คอินช่วงบ่าย"];
      if (j.source === "walkin") chips.push("Walk-in");
      for (const g of j.groups ?? []) chips.push(`กลุ่ม ${g.label}`);
      const warn = j.slotKey && j.slotKey.slice(0, 10) !== todayBkk() ? `⚠ ลงทะเบียนไว้คนละวัน (รอบวันที่ ${j.slotKey.slice(8, 10)}/${j.slotKey.slice(5, 7)})` : undefined;
      r = j.status === "ok"
        ? { type: "success", msg: "เช็คอินสำเร็จ!", name: j.name, school: j.school, chips, warn, code: j.code }
        : { type: "warning", msg: "เช็คอินไปแล้ว!", name: j.name, school: j.school, note: `เช็คอินไปแล้วเมื่อ ${time(j.at)} น.`, chips, warn, code: j.code };
    } else if (j.status === "wronggroup") {
      const mine = groups.find((g) => g.id === scopeRef.current)?.label ?? "";
      r = { type: "error", msg: "ไม่ใช่กลุ่มของจุดนี้", name: j.name, school: j.school, note: `จุดนี้รับเฉพาะกลุ่ม “${mine}” · คนนี้อยู่ในกลุ่ม: ${j.groups.map((g) => g.label).join(", ") || "ผู้เข้าร่วมทั่วไป"}`, chips: [], code: j.code };
    } else {
      r = { type: "error", msg: j.status === "invalid" ? "QR ไม่ถูกต้อง" : "ไม่พบรหัสนี้", note: j.status === "invalid" ? "QR นี้ไม่ใช่ตั๋วของงาน หรือถูกแก้ไข" : "ไม่พบรหัสนี้ในระบบ", chips: [] };
    }
    playSound(r.type === "success" ? "success" : r.type === "warning" ? "warning" : "error");
    navigator.vibrate?.(r.type === "success" ? 60 : [80, 60, 80]);
    setLast(r);
    setPopup(r.type !== "success");
  }, [groups]);

  /** สแกน/กรอกรหัส */
  const scanFlow = useCallback(async (body: Record<string, unknown>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const j = await post(body);
      if (j) { showResult(j); loadHist(); }
    } catch {
      playSound("error");
      notify("error", "เชื่อมต่อไม่ได้", "ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
    } finally {
      setTimeout(() => { busy.current = false; }, 800);
    }
  }, [post, showResult, loadHist]);

  function submitCode(e: React.FormEvent) {
    e.preventDefault();
    const v = code.trim();
    if (!v) return;
    setCode(""); codeInput.current?.focus();
    // มีจุด = เนื้อหา QR (รหัส+ลายเซ็น) / ไม่มี = รหัสเปล่า (พิมพ์แค่ 6 หลักท้ายก็ได้ เซิร์ฟเวอร์เติมคำนำหน้าให้)
    scanFlow(v.includes(".") ? { payload: v } : { code: v });
  }

  const stopCamera = useCallback(async () => {
    const sc = scannerRef.current;
    scannerRef.current = null;
    if (sc) { try { await sc.stop(); sc.clear(); } catch {} }
    setScanning(false); setCamOpen(false);
  }, []);

  function openCamera() {
    setPopup(false); setCamErr(""); setCamOpen(true);
  }

  // กล้อง: เปิดเป็นหน้าต่างเต็มจอ รอ 250ms ให้ช่องวิดีโอพร้อมก่อนเริ่ม (กัน React เริ่ม/ปิดซ้ำ) สแกนได้แล้วปิดกล้องและแจ้งผลทันที
  useEffect(() => {
    if (!camOpen) return;
    let cancelled = false;
    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setCamErr("เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเข้าเว็บผ่าน https) กรุณาใช้ช่องค้นหา/กรอกรหัสแทน");
        return;
      }
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats: F } = await import("html5-qrcode");
        if (cancelled) return;
        const scanner = new Html5Qrcode(REGION_ID, { verbose: false, formatsToSupport: [F.QR_CODE] });
        scannerRef.current = scanner;
        const onDecoded = (t: string) => { stopCamera(); scanFlow({ payload: t }); };
        const qrbox = (vw: number) => { const w = Math.floor(Math.min(vw, 300) * 0.8); return { width: w, height: w }; };
        try {
          await scanner.start({ facingMode: "environment" }, { fps: 10, qrbox, aspectRatio: 1.33 }, onDecoded, () => {});
        } catch (e1) {
          if (/NotAllowed|Permission/i.test(`${e1}`)) throw e1;
          // เครื่องบางรุ่นไม่รับเงื่อนไขกล้องหลัง/สัดส่วนภาพ: ลองเลือกกล้องจากรายชื่อแทน
          const cams = await Html5Qrcode.getCameras();
          if (!cams.length) throw e1;
          const back = cams.find((c) => /back|rear|environment|หลัง/i.test(c.label)) ?? cams[cams.length - 1];
          await scanner.start(back.id, { fps: 10, qrbox }, onDecoded, () => {});
        }
        if (cancelled) { stopCamera(); return; }
        setScanning(true);
      } catch (e) {
        if (cancelled) return;
        const t = `${e instanceof Error ? e.name + " " + e.message : e}`;
        setCamErr(/NotAllowed|Permission/i.test(t)
          ? "ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณากดอนุญาตกล้องในเบราว์เซอร์ แล้วลองใหม่"
          : /NotFound|no camera|Devices/i.test(t)
            ? "ไม่พบกล้องในอุปกรณ์นี้ กรุณาใช้ช่องค้นหา/กรอกรหัสแทน"
            : `เปิดกล้องไม่สำเร็จ: ${e instanceof Error ? e.message : "ลองใหม่อีกครั้ง"}`);
        setScanning(false);
      }
    }
    const t = setTimeout(start, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [camOpen, scanFlow, stopCamera]);

  /** จุดของกลุ่ม: สถานะ "มาแล้ว" ต้องดูจากเช็คอินของกลุ่มนั้น ไม่ใช่เช็คอินงาน Open House */
  const withScopeStatus = useCallback(async (rows: Person[]): Promise<Person[]> => {
    const sc = scopeRef.current;
    if (!sc || !rows.length) return rows;
    try {
      const r = await fetch(`/api/checkin/group?scope=${sc}&ids=${rows.map((p) => p.id).join(",")}`, { cache: "no-store" });
      const j = r.ok ? await r.json() : { checked: {} };
      return rows.map((p) => ({ ...p, checkedInAt: (j.checked as Record<string, string>)[p.id] ?? null }));
    } catch { return rows.map((p) => ({ ...p, checkedInAt: null })); }
  }, []);

  // ค้นหาด้วยชื่อ/โรงเรียน/เบอร์/รหัส
  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/participants?q=${encodeURIComponent(term)}&limit=8`);
        if (r.status === 401) { router.replace("/login?next=/scan"); return; }
        const j = await r.json();
        setFound(await withScopeStatus(j.rows ?? []));
      } catch { setFound([]); }
      setDoneFor(term);
    }, 250);
    return () => clearTimeout(t);
  }, [q, router, withScopeStatus]);
  const searching = q.trim() !== "" && doneFor !== q.trim();

  async function checkInPerson(p: Person) {
    const ok = await confirmDialog("ยืนยันเช็คอิน?", [p.school, p.code].filter(Boolean).join(" · "), { okLabel: "เช็คอิน", highlight: p.name });
    if (!ok) return;
    const j = await post({ participantId: p.id });
    if (!j) return;
    showResult(j);
    // อัปเดตผลค้นหาและประวัติ
    const r = await fetch(`/api/participants?q=${encodeURIComponent(q.trim())}&limit=8`);
    if (r.ok) setFound(await withScopeStatus((await r.json()).rows ?? []));
    loadHist();
  }

  const SC = {
    success: { card: "bg-emerald-50 border-emerald-400", icon: "bg-emerald-100 text-emerald-600", text: "text-emerald-700", glyph: "✓" },
    warning: { card: "bg-amber-50 border-amber-400", icon: "bg-amber-100 text-amber-600", text: "text-amber-700", glyph: "!" },
    error: { card: "bg-rose-50 border-rose-400", icon: "bg-rose-100 text-rose-600", text: "text-rose-700", glyph: "✕" },
  } as const;
  const sc = last ? SC[last.type] : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      {groups.length > 0 && (
        <section className={`card flex flex-wrap items-center gap-x-3 gap-y-2 p-3 md:p-4 ${scope ? "!border-brand" : ""}`}>
          <label htmlFor="scan-scope" className="text-[0.875rem] font-bold">จุดนี้เช็คอินให้</label>
          <select id="scan-scope" value={scope} onChange={(e) => pickScope(e.target.value)} className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-[0.9375rem] md:max-w-xs md:flex-none">
            <option value="">งาน Open House (รับทุกคน)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>งานกลุ่ม {g.label} (เฉพาะสมาชิก)</option>)}
          </select>
          {scope && <span className="text-[0.8125rem] text-muted">นับเป็นเช็คอินของงานกลุ่มนี้แยกต่างหาก (ไม่กระทบเช็คอินงาน Open House) · คนนอกกลุ่มเช็คอินไม่ได้</span>}
        </section>
      )}
      {/* ค้นหาด้วยชื่อ */}
      <section className="card p-4 md:p-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h2 className="flex items-center gap-2 text-[0.9375rem] font-bold text-brand md:text-base"><Icon name="search" size={18} /> ค้นหาด้วยชื่อเพื่อเช็คอิน</h2>
          <span className="text-[0.8125rem] text-muted">กรณีไม่มี QR / จำรหัสไม่ได้</span>
        </div>
        <input
          className="field mt-3" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="พิมพ์ชื่อ · โรงเรียน · เบอร์ · รหัส..."
        />
        {q.trim() && (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {searching && found.length === 0 && <li className="px-4 py-4 text-center text-muted">กำลังค้นหา...</li>}
            {!searching && found.length === 0 && <li className="px-4 py-4 text-center text-muted">ไม่พบรายการ</li>}
            {found.map((p) => (
              <li key={p.id} className={`flex items-center gap-3 px-4 py-3 ${p.checkedInAt ? "bg-emerald-50/70" : ""}`}>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.9375rem] font-bold md:text-base">{p.name}</div>
                  <div className="truncate text-[0.8125rem] text-muted">{[p.school, p.phone, p.code].filter(Boolean).join(" · ")}</div>
                </div>
                {p.checkedInAt ? (
                  <span className="shrink-0 rounded-md bg-emerald-100 px-2.5 py-1 text-[0.8125rem] font-bold text-emerald-700">มาแล้ว {time(p.checkedInAt)}</span>
                ) : (
                  <button onClick={() => checkInPerson(p)} className="h-10 shrink-0 rounded-[10px] bg-emerald-500 px-5 text-[0.875rem] font-bold text-white shadow-sm hover:bg-emerald-600 active:scale-[.97]">
                    มา
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* พื้นที่สแกน / กรอกรหัส (การ์ดเปลี่ยนสีตามผลสแกนล่าสุด) */}
      <section className={`relative rounded-[20px] border-4 px-4 pb-6 pt-14 text-center transition-colors md:px-8 md:pb-8 md:pt-10 ${sc ? sc.card : "border-line bg-surface-2"}`}>
        <div className="absolute right-4 top-4 rounded-xl bg-surface px-4 py-2 text-right shadow-sm">
          <div>
            <span className="text-xl font-extrabold md:text-2xl">{total.toLocaleString("th-TH")}</span>
            <span className="ml-1.5 text-[0.8125rem] font-semibold text-muted md:ml-2 md:text-[0.8125rem]">คนวันนี้</span>
          </div>
          <div className="text-[0.8125rem] font-semibold text-muted md:text-[0.8125rem]">เช้า {split.morning} · บ่าย {split.afternoon}</div>
        </div>

        {last && sc ? (
          <div>
            <div className={`mx-auto grid h-16 w-16 place-items-center rounded-2xl text-3xl font-black md:h-20 md:w-20 md:text-4xl ${sc.icon}`}>{sc.glyph}</div>
            <h2 className={`mt-3 text-xl font-extrabold md:mt-4 md:text-3xl ${sc.text}`}>{last.msg}</h2>
            {last.name && <p className="mt-2 text-[1.0625rem] font-bold leading-snug text-slate-800 md:text-xl">{last.name}</p>}
            {last.school && <p className="mt-0.5 text-[0.8125rem] text-slate-500 md:text-[0.9375rem]">{last.school}</p>}
            {last.note && <p className="mt-1.5 text-[0.8125rem] font-semibold text-slate-600 md:text-[0.9375rem]">{last.note}</p>}
            {(last.chips.length > 0 || last.warn) && (
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {last.chips.map((c) => <span key={c} className="rounded-full bg-surface px-3 py-1 text-[0.8125rem] font-bold text-brand shadow-sm md:text-[0.8125rem]">{c}</span>)}
                {last.warn && <span className="rounded-full bg-amber-100 px-3 py-1 text-[0.8125rem] font-bold text-amber-800">{last.warn}</span>}
              </div>
            )}
            {last.code && <p className="mt-2 font-mono text-[0.8125rem] tracking-widest text-muted">{last.code}</p>}
          </div>
        ) : (
          <div>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-line bg-surface-2 text-muted md:h-20 md:w-20">
              <Icon name="camera" size={32} />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-body md:mt-5 md:text-3xl">พร้อมสแกน</h2>
            <p className="mt-1 text-[0.8125rem] text-muted md:text-[0.9375rem]">สแกน QR หรือยิงบาร์โค้ดเพื่อเช็คอิน</p>
          </div>
        )}

        <form onSubmit={submitCode} className="mx-auto mt-6 max-w-xl">
          <input
            ref={codeInput} className="field scan-input" value={code} onChange={(e) => setCode(e.target.value)}
            autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go"
            placeholder="พิมพ์รหัส 6 หลัก หรือยิงบาร์โค้ด"
          />
        </form>

        <div className="mt-5">
          <button onClick={openCamera} className="btn inline-flex !min-h-12 !rounded-2xl px-7 text-[1rem]">
            <Icon name="camera" size={20} /> {last ? "สแกนคนถัดไปด้วยกล้อง" : "สแกนด้วยกล้องมือถือ"}
          </button>
        </div>
      </section>

      {/* ประวัติวันนี้ */}
      <section>
        <div className="mb-2 flex items-center gap-3 px-1">
          <h2 className="text-base font-extrabold md:text-lg">ประวัติการเช็คอินวันนี้{scope ? ` · ${groups.find((g) => g.id === scope)?.label ?? ""}` : ""}</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[0.8125rem] font-bold text-emerald-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
          </span>
          <select className="ml-auto max-w-[55%] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[0.8125rem] font-semibold text-ink" value={slotSel} onChange={(e) => pickSlot(e.target.value)} aria-label="เลือกวันและช่วงเวลา">
            <option value="">วันนี้ · ทั้งหมด {total.toLocaleString("th-TH")} คน</option>
            {slotOpts.map((o) => <option key={o.key} value={o.key}>{slotLabel(o)} — {o.count.toLocaleString("th-TH")} คน</option>)}
          </select>
        </div>
        {slotSel && <p className="mb-2 px-1 text-[0.8125rem] text-muted">แสดง {rowTotal.toLocaleString("th-TH")} คน · เช้า = ก่อน 12:00 น. · บ่าย = 12:00 น. เป็นต้นไป</p>}
        <div className="card overflow-hidden">
          {rows.length === 0 ? (
            <p className="py-10 text-center text-muted">{slotSel ? "ยังไม่มีผู้เช็คอินในช่วงนี้" : "ยังไม่มีผู้เช็คอินวันนี้"}</p>
          ) : (
            <ul className={`divide-y divide-line ${slotSel ? "max-h-[36rem] overflow-y-auto" : ""}`}>
              {rows.map((h) => (
                <li key={h.key} className="flex items-center gap-3 px-4 py-3 md:px-5">
                  <span className="shrink-0 rounded-md bg-emerald-100 px-2.5 py-1 text-[0.8125rem] font-bold text-emerald-700">{time(h.at)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[0.875rem] font-semibold md:text-base">{h.name} <span className="ml-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[0.8125rem] font-bold text-sky-700">{dayPeriod(h.at)}</span></div>
                    <div className="truncate text-[0.8125rem] text-muted">{h.school ?? "-"}</div>
                  </div>
                  <div className="shrink-0 text-right text-[0.8125rem] text-muted">
                    <div>{h.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}</div>
                    {h.method && <div>{h.method === "manual" ? "แมนนวล" : "QR"}</div>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ผลที่ต้องให้ดู (เช็คอินซ้ำ / QR ผิด / ไม่พบ) แสดงเป็น pop-up กลางจอจนกว่าจะแตะปิด */}
      {popup && last && last.type !== "success" && (
        <PopupCard
          kind={last.type === "warning" ? "warn" : "error"} title={last.msg} text={last.name ? undefined : last.note}
          okLabel="สแกนคนถัดไป" onClose={() => { setPopup(false); codeInput.current?.focus(); }}
        >
          {last.name && (
            <div style={{ marginTop: 10 }}>
              <p style={{ margin: 0, fontSize: 19, fontWeight: 800, lineHeight: 1.3 }}>{last.name}</p>
              {last.school && <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "#64708a" }}>{last.school}</p>}
              {last.note && <p style={{ margin: "6px 0 0", fontSize: 13.5, fontWeight: 600, color: "#92400e" }}>{last.note}</p>}
            </div>
          )}
          {(last.chips.length > 0 || last.warn) && (
            <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
              {last.chips.map((c) => <span key={c} style={{ borderRadius: 99, background: "#fff3ec", color: "#e8501a", padding: "4px 12px", fontSize: 13, fontWeight: 700 }}>{c}</span>)}
              {last.warn && <span style={{ borderRadius: 99, background: "#fef3c7", color: "#92400e", padding: "4px 12px", fontSize: 13, fontWeight: 700 }}>{last.warn}</span>}
            </div>
          )}
        </PopupCard>
      )}

      {/* กล้องสแกน (เต็มจอ) */}
      {camOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-black shadow-2xl">
            <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-black/60 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <span className={`inline-block h-2 w-2 rounded-full ${scanning ? "animate-pulse bg-green-400" : "bg-yellow-400"}`} />
                {scanning ? "กำลังสแกน..." : camErr ? "เปิดกล้องไม่ได้" : "กำลังเปิดกล้อง..."}
              </div>
              <button onClick={stopCamera} aria-label="ปิดกล้อง" className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-white hover:bg-white/30">✕</button>
            </div>
            <div id={REGION_ID} className="scan-region aspect-[3/4] w-full bg-black" />
            {scanning && !camErr && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-56 w-56">
                  <i className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-[#ff7a00]" />
                  <i className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-[#ff7a00]" />
                  <i className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-[#ff7a00]" />
                  <i className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-[#ff7a00]" />
                  <b className="scan-line absolute inset-x-0 top-0 h-0.5 bg-[#ff7a00]/80" />
                </div>
              </div>
            )}
            {camErr && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 px-6 text-center">
                <p className="mb-4 text-sm font-bold text-white">{camErr}</p>
                <div className="flex gap-2">
                  <button onClick={() => { setCamErr(""); setCamOpen(false); setTimeout(() => setCamOpen(true), 50); }} className="rounded-xl bg-white/20 px-5 py-2.5 text-sm font-bold text-white">ลองใหม่</button>
                  <button onClick={stopCamera} className="rounded-xl bg-[#ff7a00] px-5 py-2.5 text-sm font-bold text-white">ปิด</button>
                </div>
              </div>
            )}
            {scanning && !camErr && (
              <div className="absolute inset-x-0 bottom-0 bg-black/60 py-3 text-center">
                <p className="text-xs text-white/70">จ่อ QR ในกรอบสีส้ม</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
