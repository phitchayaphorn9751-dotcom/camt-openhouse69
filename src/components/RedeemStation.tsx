"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/admin/Icon";

type Info = { name: string; code: string; school: string | null };
type Res =
  | ({ status: "ok" | "duplicate"; at: string } & Info)
  | ({ status: "ineligible"; reason: "not_checked_in" | "no_survey" } & Info)
  | { status: "invalid" | "notfound" };
type Hist = { name: string; school: string | null; at: string };

const time = (iso: string) =>
  iso ? new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "";

/** จุดแลกของรางวัล: สแกนตั๋วรางวัล (RW:…) หรือกรอกรหัส แลกได้ครั้งเดียวต่อคน */
export default function RedeemStation() {
  const router = useRouter();
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState("");
  const [camOn, setCamOn] = useState(false);
  const [code, setCode] = useState("");
  const [hist, setHist] = useState<Hist[]>([]);
  const [total, setTotal] = useState(0);
  const busy = useRef(false);
  const codeInput = useRef<HTMLInputElement>(null);

  const loadHist = useCallback(async () => {
    try {
      const r = await fetch("/api/redeem");
      if (r.status === 401) { router.replace("/login?next=/redeem"); return; }
      const j = await r.json();
      setHist(j.rows ?? []); setTotal(j.total ?? 0);
    } catch {}
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadHist();
    const t = setInterval(loadHist, 8000);
    return () => clearInterval(t);
  }, [loadHist]);

  const flow = useCallback(async (body: Record<string, unknown>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await fetch("/api/redeem", { method: "POST", body: JSON.stringify(body) });
      if (r.status === 401) { router.replace("/login?next=/redeem"); busy.current = false; return; }
      setRes(await r.json()); navigator.vibrate?.(80); loadHist();
    } catch {
      setErr("เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ต");
      busy.current = false;
    }
  }, [router, loadHist]);

  function next() {
    setRes(null);
    setTimeout(() => { busy.current = false; codeInput.current?.focus(); }, 300);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = code.trim();
    if (!v) return;
    setCode("");
    if (v.toUpperCase().startsWith("RW:")) return flow({ payload: v });
    if (v.includes(".")) return flow({ payload: v }); // QR ตั๋วเข้างาน: ระบบจะแจ้งว่าไม่ใช่ตั๋วรางวัล
    const bare = v.replace(/\s+/g, "").toUpperCase();
    const full = /^[A-Z0-9]{6}$/.test(bare) ? `OH69-${bare}` : /^OH69[A-Z0-9]{6}$/.test(bare) ? `OH69-${bare.slice(4)}` : bare;
    flow({ code: full });
  }

  useEffect(() => {
    if (!camOn) return;
    let stop: (() => Promise<void>) | undefined;
    let cancelled = false;
    (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      const qr = new Html5Qrcode("reward-reader");
      try {
        await qr.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 240, height: 240 } }, (t) => flow({ payload: t }), () => {});
        stop = async () => { try { await qr.stop(); qr.clear(); } catch {} };
        if (cancelled) await stop();
      } catch {
        setErr("เปิดกล้องไม่ได้ กรุณาอนุญาตการใช้กล้อง หรือกรอกรหัสแทน");
        setCamOn(false);
      }
    })();
    return () => { cancelled = true; stop?.(); };
  }, [camOn, flow]);

  const tone: [string, string, string] =
    res?.status === "ok" ? ["bg-green-600", "แลกของรางวัลสำเร็จ", "✓"]
    : res?.status === "duplicate" ? ["bg-amber-500", "แลกของรางวัลไปแล้ว", "!"]
    : res?.status === "ineligible" ? ["bg-orange-600", res.reason === "no_survey" ? "ยังไม่ได้ทำแบบประเมิน" : "ยังไม่ได้เช็คอินเข้างาน", "✕"]
    : res?.status === "invalid" ? ["bg-red-600", "ไม่ใช่ตั๋วแลกของรางวัล", "✕"]
    : res ? ["bg-red-600", "ไม่พบข้อมูล", "✕"]
    : ["", "", ""];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <section className="relative rounded-[20px] border-[6px] border-[#d0d9e5] bg-[#f9fafc] px-5 pb-8 pt-10 md:px-8">
        <div className="absolute right-4 top-4 rounded-xl bg-white px-4 py-2 shadow-sm">
          <span className="text-2xl font-extrabold">{total.toLocaleString("th-TH")}</span>
          <span className="ml-2 text-[13px] font-semibold text-muted">แลกวันนี้</span>
        </div>

        {camOn ? (
          <div className="mx-auto max-w-xl pt-6">
            <div id="reward-reader" className="overflow-hidden rounded-xl bg-black [&_video]:w-full" />
            <button onClick={() => setCamOn(false)} className="btn btn-ghost mt-3 w-full">ปิดกล้อง</button>
          </div>
        ) : (
          <div className="text-center">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl border border-line bg-[#f1f4f9] text-[#64708a]">
              <Icon name="gift" size={38} />
            </div>
            <h2 className="mt-5 text-3xl font-extrabold text-[#475569]">พร้อมแลกของรางวัล</h2>
            <p className="mt-1 text-[15px] text-muted">สแกนตั๋วแลกของรางวัล หรือกรอกรหัสผู้เข้าร่วม</p>
          </div>
        )}

        <form onSubmit={submit} className="mx-auto mt-6 max-w-xl">
          <input
            ref={codeInput} className="field scan-input" value={code} onChange={(e) => setCode(e.target.value)}
            autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go"
            placeholder="พิมพ์รหัส 6 หลัก หรือยิงบาร์โค้ด"
          />
        </form>

        {!camOn && (
          <div className="mt-5 text-center">
            <button onClick={() => { setErr(""); setCamOn(true); }} className="btn inline-flex !min-h-12 !rounded-2xl px-7 text-[16px]">
              <Icon name="camera" size={20} /> สแกนด้วยกล้องมือถือ
            </button>
          </div>
        )}
        {err && <p className="mt-4 text-center text-[14px] font-semibold text-red-600">{err}</p>}
      </section>

      <section>
        <div className="mb-2 flex items-center gap-3 px-1">
          <h2 className="text-lg font-extrabold">ประวัติการแลกของรางวัลวันนี้</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[12px] font-bold text-emerald-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Live
          </span>
        </div>
        <div className="card overflow-hidden">
          {hist.length === 0 ? (
            <p className="py-10 text-center text-muted">ยังไม่มีการแลกของรางวัลวันนี้</p>
          ) : (
            <ul className="divide-y divide-line">
              {hist.map((h, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3 md:px-5">
                  <span className="shrink-0 rounded-md bg-emerald-100 px-2.5 py-1 text-[13px] font-bold text-emerald-700">{time(h.at)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{h.name}</div>
                    <div className="truncate text-[13px] text-muted">{h.school ?? "-"}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {res && (
        <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center text-white ${tone[0]}`}>
          <div className="text-7xl">{tone[2]}</div>
          <div className="mt-3 text-2xl font-extrabold">{tone[1]}</div>
          {"name" in res && (
            <>
              <div className="mt-6 text-4xl font-extrabold leading-tight">{res.name}</div>
              {res.school && <div className="mt-1 text-lg opacity-90">{res.school}</div>}
              <div className="mt-2 font-mono tracking-wider opacity-90">{res.code}</div>
              {res.status === "duplicate" && <div className="mt-3 text-lg">แลกไปแล้วเมื่อ {time(res.at)} น.</div>}
            </>
          )}
          <button onClick={next} className="mt-10 min-h-14 rounded-xl bg-white px-10 text-lg font-extrabold text-ink">รายการถัดไป</button>
        </div>
      )}
    </div>
  );
}
