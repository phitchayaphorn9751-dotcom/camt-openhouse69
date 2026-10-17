"use client";
import { useEffect, useState } from "react";

/**
 * ตั๋วแลกของรางวัล: เด็กแสดงหน้าจอนี้ให้เจ้าหน้าที่ดูเพื่อรับของรางวัล
 * มีนาฬิกาเดินสดและแถบแสงเคลื่อนไหว เพื่อให้เจ้าหน้าที่แยกหน้าจอจริงออกจากภาพที่ถ่ายส่งต่อกัน
 */
export default function RewardTicket({ code, name, school }: { code: string; name: string; school: string | null }) {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Bangkok" }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="ticket w-full" style={{ filter: "drop-shadow(0 14px 30px rgb(168 85 247 / .35))" }}>
      <div className="ticket-top px-6 pb-6 pt-6 text-center" style={{ background: "linear-gradient(120deg,#4c1d95,#7c3aed 40%,#c084fc 62%,#f59e0b)", borderTop: "2px solid #fcd34d", color: "#fff" }}>
        <p className="text-[12px] font-bold uppercase tracking-[.25em] text-amber-200">🎁 Reward Ticket</p>
        <p className="mt-1 text-2xl font-extrabold">ตั๋วแลกของรางวัล</p>
      </div>
      <div className="ticket-bottom px-6 pb-6 pt-7 text-center">
        <div className="reward-shine mx-auto grid h-28 w-28 place-items-center rounded-3xl text-6xl" aria-hidden>🎁</div>
        <p className="mt-4 text-2xl font-extrabold leading-tight">{name}</p>
        {school && <p className="mt-1 text-[14px] text-muted">{school}</p>}
        <p className="mt-4 text-[14px] font-semibold text-purple-700">แสดงตั๋วนี้ให้เจ้าหน้าที่เพื่อรับของรางวัล</p>
        <p className="mx-auto mt-5 inline-block rounded-xl bg-purple-50 px-5 py-2 font-mono text-lg font-bold tracking-[.3em] text-purple-900">{code}</p>
        <p className="mt-2 text-[13px] tabular-nums text-muted">เวลา {now || "--:--:--"} น.</p>
      </div>
    </div>
  );
}
