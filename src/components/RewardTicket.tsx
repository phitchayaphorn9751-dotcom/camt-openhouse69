"use client";
import { useEffect, useState } from "react";

/** ตั๋วเต็มใบ: ใช้ทั้งในหน้าจอเต็มและเป็นหน้าตัวอย่าง มีนาฬิกาเดินสดทุกวินาทีกันการแคปหน้าจอ */
function FullTicket({ code, name, school, qr, now }: { code: string; name: string; school?: string | null; qr: string; now: string }) {
  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-6 pt-7 text-center text-white" style={{ background: "linear-gradient(135deg,#fb923c,#ea580c)", overflow: "hidden" }}>
        <span aria-hidden style={{ position: "absolute", right: -50, top: -60, width: 170, height: 170, borderRadius: 99, border: "22px solid rgba(255,255,255,.14)" }} />
        <span aria-hidden style={{ position: "absolute", left: -40, bottom: -60, width: 130, height: 130, borderRadius: 99, background: "rgba(255,255,255,.12)" }} />
        <p style={{ position: "relative" }} className="text-[12px] font-bold uppercase tracking-[.25em] text-white/90">🎁 Reward Ticket</p>
        <p style={{ position: "relative" }} className="mt-1 text-[26px] font-extrabold">ตั๋วแลกของรางวัล</p>
        <p style={{ position: "relative" }} className="mt-2 text-[17px] font-bold text-white">{name}</p>
        {school && <p style={{ position: "relative" }} className="text-[13px] text-white/85">{school}</p>}
      </div>
      <div className="ticket-bottom px-6 pb-6 pt-7 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-64" />
        <p className="mt-4 text-[15px] font-bold text-brand">แสดงตั๋วนี้ที่จุดแลกของรางวัล</p>
        <p className="mt-1 font-mono text-[14px] font-bold tracking-[.25em] text-slate-600">{code}</p>
        <p className="mt-1 text-[13px] tabular-nums text-muted">เวลา {now || "--:--:--"} น.</p>
      </div>
    </div>
  );
}

/**
 * ตั๋วแลกของรางวัลบนหน้าตั๋ว: แสดงเป็นแถบย่อ แตะแล้วเปิดตั๋วเต็มหน้าจอ
 * เต็มจอมีนาฬิกาเดินสดให้เจ้าหน้าที่แยกหน้าจอจริงออกจากภาพแคป
 */
export default function RewardTicket({ code, name, school, qr }: { code: string; name: string; school?: string | null; qr: string }) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState("");

  useEffect(() => {
    if (!open) return;
    const tick = () =>
      setNow(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Bangkok" }));
    tick();
    const t = setInterval(tick, 1000);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => { clearInterval(t); document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <>
      <button
        type="button" onClick={() => setOpen(true)}
        className="ticket relative block w-full overflow-hidden rounded-2xl text-left text-white active:scale-[.99]"
        style={{ background: "linear-gradient(135deg,#fb923c,#ea580c)", padding: "18px 18px", transition: "transform .1s" }}
      >
        <span aria-hidden style={{ position: "absolute", right: -40, top: -50, width: 140, height: 140, borderRadius: 99, border: "20px solid rgba(255,255,255,.14)" }} />
        <span className="relative flex items-center gap-3.5">
          <span className="grid h-14 w-14 flex-none place-items-center rounded-2xl bg-white/25 text-3xl">🎁</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-[.25em] text-white/85">Reward Ticket</span>
            <span className="block text-[19px] font-extrabold leading-tight">ตั๋วแลกของรางวัล</span>
            <span className="mt-0.5 block text-[13px] text-white/90">แตะเพื่อแสดงตั๋วเต็มหน้าจอ</span>
          </span>
          <span aria-hidden className="text-2xl font-bold">›</span>
        </span>
      </button>

      {open && (
        <div
          role="dialog" aria-modal="true" aria-label="ตั๋วแลกของรางวัล"
          className="pp fixed inset-0 z-50 overflow-y-auto"
          style={{ animation: "pop-fade .18s ease-out" }}
        >
          <div aria-hidden className="pp-decor" />
          <div className="relative mx-auto flex min-h-full w-full max-w-sm flex-col justify-center px-4 py-6">
            <FullTicket code={code} name={name} school={school} qr={qr} now={now} />
            <button
              onClick={() => setOpen(false)}
              className="mx-auto mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-white/25 px-7 text-[15px] font-bold text-white backdrop-blur active:bg-white/35"
            >
              ✕ ปิดตั๋ว
            </button>
          </div>
        </div>
      )}
    </>
  );
}
