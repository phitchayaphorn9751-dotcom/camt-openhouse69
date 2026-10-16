"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";
import { dayPeriod } from "@/lib/slot";
import { notify } from "@/lib/toast";

type Res =
  | { status: "ok" | "duplicate"; name: string; code: string; school: string | null; source: string; at: string; slot: string | null; slotKey: string | null }
  | { status: "invalid" | "notfound" };
type Person = { id: string; code: string; name: string; phone: string | null; school: string | null; source: string; checkedInAt: string | null };
type Hist = { checked_in_at: string; method: string; station: string | null; participants: { name: string; school: string | null; source: string } | { name: string; school: string | null; source: string }[] | null };

const todayBkk = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
const time = (iso: string) =>
  iso ? new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "";

/** จุดเช็คอิน: ค้นหาด้วยชื่อ / กรอกหรือยิงรหัส / สแกนด้วยกล้อง + ประวัติเช็คอินวันนี้ (อัปเดตอัตโนมัติ) */
export default function CheckInStation() {
  const router = useRouter();
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [camOn, setCamOn] = useState(false);
  const [code, setCode] = useState("");
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Person[]>([]);
  const [doneFor, setDoneFor] = useState("");
  const [hist, setHist] = useState<Hist[]>([]);
  const [total, setTotal] = useState(0);
  const [split, setSplit] = useState({ morning: 0, afternoon: 0 });
  const busy = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);

  const loadHist = useCallback(async () => {
    try {
      const r = await fetch("/api/checkin?limit=20");
      if (r.status === 401) { router.replace("/login?next=/scan"); return; }
      const j = await r.json();
      setHist(j.rows ?? []); setTotal(j.total ?? 0); setSplit({ morning: j.morning ?? 0, afternoon: j.afternoon ?? 0 });
    } catch {}
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadHist();
    const t = setInterval(loadHist, 8000);
    return () => clearInterval(t);
  }, [loadHist]);

  const post = useCallback(async (body: Record<string, unknown>) => {
    const r = await fetch("/api/checkin", { method: "POST", body: JSON.stringify(body) });
    if (r.status === 401) { router.replace("/login?next=/scan"); return null; }
    return (await r.json()) as Res;
  }, [router]);

  /** สแกน/กรอกรหัส: แสดงผลเต็มจอ (เขียว/เหลือง/แดง) */
  const scanFlow = useCallback(async (body: Record<string, unknown>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const j = await post(body);
      if (!j) { busy.current = false; return; }
      setRes(j); navigator.vibrate?.(80); loadHist();
      if (j.status === "ok") notify("success", "เช็คอินสำเร็จ", j.name);
      else if (j.status === "duplicate") notify("warn", "เช็คอินไปแล้ว", j.name);
      else if (j.status === "invalid") notify("error", "QR Code ไม่ถูกต้อง");
      else notify("error", "ไม่พบรหัสนี้ในระบบ");
    } catch {
      notify("error", "เชื่อมต่อไม่ได้", "ตรวจสอบอินเทอร์เน็ต");
      setErr("เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ต");
      busy.current = false;
    }
  }, [post, loadHist]);

  function next() {
    setRes(null);
    setTimeout(() => { busy.current = false; codeInput.current?.focus(); }, 300);
  }

  function submitCode(e: React.FormEvent) {
    e.preventDefault();
    const v = code.trim();
    if (!v) return;
    setCode("");
    // มีจุด = เนื้อหา QR (รหัส+ลายเซ็น) / ไม่มี = รหัสเปล่า (พิมพ์แค่ 6 หลักท้ายก็ได้ เซิร์ฟเวอร์เติมคำนำหน้าให้)
    scanFlow(v.includes(".") ? { payload: v } : { code: v });
  }

  // กล้องมือถือ (เปิดเมื่อกดปุ่มเท่านั้น)
  useEffect(() => {
    if (!camOn) return;
    let stop: (() => Promise<void>) | undefined;
    let cancelled = false;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      const qr = new Html5Qrcode("reader");
      try {
        await qr.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 } },
          (t) => scanFlow({ payload: t }), () => {});
        stop = async () => { try { await qr.stop(); qr.clear(); } catch {} };
        if (cancelled) await stop();
      } catch {
        setErr("เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้อง หรือใช้ช่องค้นหา/กรอกรหัสแทน");
        setCamOn(false);
      }
    })();
    return () => { cancelled = true; stop?.(); };
  }, [camOn, scanFlow]);

  // ค้นหาด้วยชื่อ/โรงเรียน/เบอร์/รหัส
  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/participants?q=${encodeURIComponent(term)}&limit=8`);
        if (r.status === 401) { router.replace("/login?next=/scan"); return; }
        const j = await r.json();
        setFound(j.rows ?? []);
      } catch { setFound([]); }
      setDoneFor(term);
    }, 250);
    return () => clearTimeout(t);
  }, [q, router]);
  const searching = q.trim() !== "" && doneFor !== q.trim();

  async function checkInPerson(p: Person) {
    const j = await post({ participantId: p.id });
    if (!j) return;
    setToast(j.status === "ok" ? `✓ เช็คอิน ${p.name} แล้ว` : j.status === "duplicate" ? `${p.name} เช็คอินไปแล้ว` : "ทำรายการไม่สำเร็จ");
    // อัปเดตผลค้นหาและประวัติ
    const r = await fetch(`/api/participants?q=${encodeURIComponent(q.trim())}&limit=8`);
    if (r.ok) setFound((await r.json()).rows ?? []);
    loadHist();
  }

  const tone =
    res?.status === "ok" ? ["bg-green-600", "เช็คอินสำเร็จ"]
    : res?.status === "duplicate" ? ["bg-amber-500", "เข้างานไปแล้ว"]
    : res ? ["bg-red-600", res.status === "invalid" ? "QR ไม่ถูกต้อง" : "ไม่พบข้อมูล"]
    : ["", ""];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      {/* ค้นหาด้วยชื่อ */}
      <section className="card p-4 md:p-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h2 className="flex items-center gap-2 font-bold text-brand"><Icon name="search" size={18} /> ค้นหาด้วยชื่อเพื่อเช็คอิน</h2>
          <span className="text-[13px] text-muted">กรณีไม่มี QR / จำรหัสไม่ได้</span>
        </div>
        <input
          className="field mt-3" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="พิมพ์ชื่อ · โรงเรียน · เบอร์ · รหัส..."
        />
        {toast && <div className="mt-3 rounded-lg bg-orange-50 px-4 py-2.5 text-center text-[14px] font-semibold text-brand">{toast}</div>}
        {q.trim() && (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {searching && found.length === 0 && <li className="px-4 py-4 text-center text-muted">กำลังค้นหา...</li>}
            {!searching && found.length === 0 && <li className="px-4 py-4 text-center text-muted">ไม่พบรายการ</li>}
            {found.map((p) => (
              <li key={p.id} className={`flex items-center gap-3 px-4 py-3 ${p.checkedInAt ? "bg-emerald-50/70" : ""}`}>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{p.name}</div>
                  <div className="truncate text-[13px] text-muted">{[p.school, p.phone, p.code].filter(Boolean).join(" · ")}</div>
                </div>
                {p.checkedInAt ? (
                  <span className="shrink-0 rounded-md bg-emerald-100 px-2.5 py-1 text-[13px] font-bold text-emerald-700">มาแล้ว {time(p.checkedInAt)}</span>
                ) : (
                  <button onClick={() => checkInPerson(p)} className="h-10 shrink-0 rounded-[10px] bg-emerald-500 px-5 text-[14px] font-bold text-white shadow-sm hover:bg-emerald-600 active:scale-[.97]">
                    มา
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* พื้นที่สแกน / กรอกรหัส */}
      <section className="relative rounded-[20px] border-[6px] border-[#d0d9e5] bg-[#f9fafc] px-5 pb-8 pt-10 md:px-8">
        <div className="absolute right-4 top-4 rounded-xl bg-white px-4 py-2 text-right shadow-sm">
          <div>
            <span className="text-2xl font-extrabold">{total.toLocaleString("th-TH")}</span>
            <span className="ml-2 text-[13px] font-semibold text-muted">คนวันนี้</span>
          </div>
          <div className="text-[12px] font-semibold text-muted">เช้า {split.morning} · บ่าย {split.afternoon}</div>
        </div>

        {camOn ? (
          <div className="mx-auto max-w-xl pt-6">
            <div id="reader" className="overflow-hidden rounded-xl bg-black [&_video]:w-full" />
            <button onClick={() => setCamOn(false)} className="btn btn-ghost mt-3 w-full">ปิดกล้อง</button>
          </div>
        ) : (
          <div className="text-center">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-line bg-[#f1f4f9] text-[#64708a]">
              <Icon name="camera" size={38} />
            </div>
            <h2 className="mt-5 text-3xl font-extrabold text-[#475569]">พร้อมสแกน</h2>
            <p className="mt-1 text-[15px] text-muted">สแกน QR หรือยิงบาร์โค้ดเพื่อเช็คอิน</p>
          </div>
        )}

        <form onSubmit={submitCode} className="mx-auto mt-6 max-w-xl">
          <input
            ref={codeInput} className="field scan-input" value={code} onChange={(e) => setCode(e.target.value)}
            autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go"
            placeholder="พิมพ์รหัส 6 หลัก หรือยิงบาร์โค้ด"
          />
        </form>

        {!camOn && (
          <div className="mt-5 text-center">
            <button
              onClick={() => { setErr(""); setCamOn(true); }}
              className="btn inline-flex !min-h-12 !rounded-2xl px-7 text-[16px]"
            >
              <Icon name="camera" size={20} /> สแกนด้วยกล้องมือถือ
            </button>
          </div>
        )}
        {err && <p className="mt-4 text-center text-[14px] font-semibold text-red-600">{err}</p>}
      </section>

      {/* ประวัติวันนี้ */}
      <section>
        <div className="mb-2 flex items-center gap-3 px-1">
          <h2 className="text-lg font-extrabold">ประวัติการเช็คอินวันนี้</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[12px] font-bold text-emerald-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
          </span>
          <span className="ml-auto text-[13px] text-muted">ทั้งหมด {total.toLocaleString("th-TH")} คน</span>
        </div>
        <div className="card overflow-hidden">
          {hist.length === 0 ? (
            <p className="py-10 text-center text-muted">ยังไม่มีผู้เช็คอินวันนี้</p>
          ) : (
            <ul className="divide-y divide-line">
              {hist.map((h, i) => {
                const p = Array.isArray(h.participants) ? h.participants[0] : h.participants;
                return (
                  <li key={i} className="flex items-center gap-3 px-4 py-3 md:px-5">
                    <span className="shrink-0 rounded-md bg-emerald-100 px-2.5 py-1 text-[13px] font-bold text-emerald-700">{time(h.checked_in_at)}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{p?.name ?? "-"} <span className="ml-1 rounded-md bg-sky-50 px-1.5 py-0.5 text-[11px] font-bold text-sky-700">{dayPeriod(h.checked_in_at)}</span></div>
                      <div className="truncate text-[13px] text-muted">{p?.school ?? "-"}</div>
                    </div>
                    <div className="shrink-0 text-right text-[12px] text-muted">
                      <div>{p?.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}</div>
                      <div>{h.method === "manual" ? "แมนนวล" : "QR"}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {res && (
        <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center text-white ${tone[0]}`}>
          <div className="text-7xl">{res.status === "ok" ? "✓" : res.status === "duplicate" ? "!" : "✕"}</div>
          <div className="mt-3 text-2xl font-extrabold">{tone[1]}</div>
          {"name" in res && (
            <>
              <div className="mt-6 text-4xl font-extrabold leading-tight">{res.name}</div>
              {res.school && <div className="mt-1 text-lg opacity-90">{res.school}</div>}
              <div className="mt-3 rounded-full bg-white/25 px-5 py-1.5 text-lg font-extrabold">
                {dayPeriod(res.at) === "เช้า" ? "☀️ เช็คอินช่วงเช้า" : "🌇 เช็คอินช่วงบ่าย"}
              </div>
              {res.slotKey && res.slotKey.slice(0, 10) !== todayBkk() && (
                <div className="mt-2 rounded-lg bg-black/25 px-4 py-1.5 text-sm font-bold">⚠ ลงทะเบียนไว้คนละวัน (รอบวันที่ {res.slotKey.slice(8, 10)}/{res.slotKey.slice(5, 7)})</div>
              )}
              <div className="mt-2 font-mono tracking-wider opacity-90">{res.code}</div>
              {res.status === "duplicate" && <div className="mt-3 text-lg">เช็คอินไปแล้วเมื่อ {time(res.at)} น.</div>}
              {res.source === "walkin" && <div className="mt-3 rounded-full bg-white/25 px-4 py-1 text-sm font-bold">Walk-in</div>}
            </>
          )}
          <button onClick={next} className="mt-10 min-h-14 rounded-xl bg-white px-10 text-lg font-extrabold text-ink">
            สแกนคนถัดไป
          </button>
        </div>
      )}
    </div>
  );
}
