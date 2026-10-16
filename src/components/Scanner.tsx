"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Res =
  | { status: "ok" | "duplicate"; name: string; code: string; school: string | null; source: string; at: string }
  | { status: "invalid" | "notfound" };

const time = (iso: string) =>
  iso ? new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "";

export default function Scanner() {
  const router = useRouter();
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [station, setStation] = useState("");
  const busy = useRef(false);
  const stationRef = useRef("");

  useEffect(() => {
    // อ่านค่าจาก localStorage ได้เฉพาะฝั่งเบราว์เซอร์ จึงตั้งค่าหลัง mount
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { const s = localStorage.getItem("oh69_station") || ""; setStation(s); stationRef.current = s; } catch {}
  }, []);

  const onScan = useCallback(async (text: string) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await fetch("/api/checkin", {
        method: "POST", body: JSON.stringify({ payload: text, station: stationRef.current || null }),
      });
      if (r.status === 401) { router.replace("/login?next=/scan"); return; }
      setRes(await r.json());
      navigator.vibrate?.(80);
    } catch {
      setErr("เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ต");
      busy.current = false;
    }
  }, [router]);

  useEffect(() => {
    let stop: (() => Promise<void>) | undefined;
    let cancelled = false;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      const qr = new Html5Qrcode("reader");
      try {
        await qr.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 } },
          (t) => onScan(t), () => {});
        stop = async () => { try { await qr.stop(); qr.clear(); } catch {} };
        if (cancelled) await stop();
      } catch {
        setErr("เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้อง หรือใช้เมนู “ค้นหา” แทน");
      }
    })();
    return () => { cancelled = true; stop?.(); };
  }, [onScan]);

  function next() { setRes(null); setTimeout(() => (busy.current = false), 400); }

  const tone =
    res?.status === "ok" ? ["bg-green-600", "เช็คอินสำเร็จ"]
    : res?.status === "duplicate" ? ["bg-amber-500", "เข้างานไปแล้ว"]
    : res ? ["bg-red-600", res.status === "invalid" ? "QR ไม่ถูกต้อง" : "ไม่พบข้อมูล"]
    : ["", ""];

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-3xl border border-line bg-white p-3 md:p-4">
        <div id="reader" className="overflow-hidden rounded-2xl bg-black [&_video]:w-full" />
        {err && <p className="mt-3 text-center text-sm font-bold text-red-600">{err}</p>}
        <input
          className="field mt-3 min-h-11 text-center text-sm" placeholder="ชื่อจุดเช็คอิน (เช่น ประตู A)" value={station}
          onChange={(e) => { setStation(e.target.value); stationRef.current = e.target.value;
            try { localStorage.setItem("oh69_station", e.target.value); } catch {} }}
        />
      </div>

      {res && (
        <div className={`fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center text-white ${tone[0]}`}>
          <div className="text-7xl">{res.status === "ok" ? "✓" : res.status === "duplicate" ? "!" : "✕"}</div>
          <div className="mt-3 text-2xl font-extrabold">{tone[1]}</div>
          {"name" in res && (
            <>
              <div className="mt-6 text-4xl font-extrabold leading-tight">{res.name}</div>
              {res.school && <div className="mt-1 text-lg opacity-90">{res.school}</div>}
              <div className="mt-2 font-mono tracking-wider opacity-90">{res.code}</div>
              {res.status === "duplicate" && <div className="mt-3 text-lg">เช็คอินไปแล้วเมื่อ {time(res.at)} น.</div>}
              {res.source === "walkin" && <div className="mt-3 rounded-full bg-white/25 px-4 py-1 text-sm font-bold">Walk-in</div>}
            </>
          )}
          <button onClick={next} className="mt-10 min-h-14 rounded-2xl bg-white px-10 text-lg font-extrabold text-ink">
            สแกนคนถัดไป
          </button>
        </div>
      )}
    </div>
  );
}
