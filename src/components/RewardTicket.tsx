"use client";
import { useEffect, useState } from "react";

/**
 * ตั๋วแลกของรางวัล: แสดงให้เจ้าหน้าที่ดูที่จุดแลกของรางวัล
 * มีนาฬิกาเดินสดทุกวินาที เพื่อแยกหน้าจอจริงออกจากภาพแคปหน้าจอ
 */
export default function RewardTicket({ code, name, qr }: { code: string; name: string; qr: string }) {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Bangkok" }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-6 pt-6 text-center text-white" style={{ background: "linear-gradient(135deg,#fb923c,#ea580c)", overflow: "hidden" }}>
        <span aria-hidden style={{ position: "absolute", right: -50, top: -60, width: 170, height: 170, borderRadius: 99, border: "22px solid rgba(255,255,255,.14)" }} />
        <span aria-hidden style={{ position: "absolute", left: -40, bottom: -60, width: 130, height: 130, borderRadius: 99, background: "rgba(255,255,255,.12)" }} />
        <p style={{ position: "relative" }} className="text-[12px] font-bold uppercase tracking-[.25em] text-white/90">🎁 Reward Ticket</p>
        <p style={{ position: "relative" }} className="mt-1 text-2xl font-extrabold">ตั๋วแลกของรางวัล</p>
        <p style={{ position: "relative" }} className="mt-1.5 text-[15px] font-semibold text-white/95">{name}</p>
      </div>
      <div className="ticket-bottom px-6 pb-5 pt-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-52" />
        <p className="mt-3 text-[14px] font-semibold text-brand">แสดงตั๋วนี้ที่จุดแลกของรางวัล</p>
        <p className="mt-1 font-mono text-[13px] font-bold tracking-[.25em] text-slate-600">{code}</p>
        <p className="mt-1 text-[12px] tabular-nums text-muted">เวลา {now || "--:--:--"} น.</p>
      </div>
    </div>
  );
}
