"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Icon from "@/components/admin/Icon";
import { notify } from "@/lib/toast";

/** QR แบบประเมินสำหรับพิมพ์ติดหน้างาน: สแกนแล้วเข้า /survey (ล็อกอิน Google แล้วเด้งไปหน้าแบบประเมินให้เลย) */
export default function SurveyQrCard() {
  const [url, setUrl] = useState("");
  const [img, setImg] = useState("");

  useEffect(() => {
    const u = `${location.origin}/survey`;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    QRCode.toDataURL(u, { margin: 2, width: 900, errorCorrectionLevel: "M" }).then(setImg).catch(() => {});
  }, []);

  function print() {
    const w = window.open("", "_blank");
    if (!w) { notify("warn", "เปิดหน้าพิมพ์ไม่ได้", "กรุณาอนุญาตป๊อปอัปของเบราว์เซอร์แล้วลองใหม่"); return; }
    w.document.write(`<!doctype html><meta charset="utf-8"><title>QR แบบประเมิน</title>
<style>body{font-family:Sarabun,system-ui,sans-serif;text-align:center;margin:0;padding:48px}h1{font-size:44px;margin:0 0 8px;color:#e8501a}p{font-size:22px;color:#334155;margin:6px 0}img{width:480px;height:480px;margin:28px auto;display:block}small{font-size:16px;color:#64748b}</style>
<h1>ทำแบบประเมิน รับตั๋วของรางวัล</h1><p>สแกน QR นี้ด้วยกล้องมือถือ แล้วเข้าสู่ระบบด้วย Google</p>
<img src="${img}" alt="QR"><p>CAMT Nextopia</p><small>${url}</small>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>`);
    w.document.close();
  }

  async function copy() {
    try { await navigator.clipboard.writeText(url); notify("success", "คัดลอกลิงก์แล้ว", url); }
    catch { notify("warn", "คัดลอกไม่ได้", url); }
  }

  return (
    <section className="card p-4 md:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="mx-auto w-40 shrink-0 rounded-xl border border-line bg-white p-2 sm:mx-0">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="QR แบบประเมิน" className="block aspect-square w-full" />
          ) : <div className="aspect-square w-full animate-pulse rounded bg-slate-100" />}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-[1rem] font-extrabold text-brand md:text-lg"><Icon name="scan" size={18} /> QR แบบประเมินสำหรับติดหน้างาน</h2>
          <p className="mt-1 text-[0.8125rem] leading-snug text-muted md:text-[0.875rem]">
            เด็กสแกน QR นี้แล้วเข้าสู่ระบบด้วย Google จะเด้งไปหน้าแบบประเมินทันที (ต้องเช็คอินแล้ว) เด็กที่ไม่สแกนก็กดทำในหน้า “บัตรผ่าน” บนเว็บได้เหมือนกัน
          </p>
          <p className="mt-2 break-all rounded-lg bg-surface-2 px-3 py-1.5 font-mono text-[0.8125rem] text-slate-600">{url || "..."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={print} disabled={!img} className="btn !min-h-10 !px-4 !text-[0.875rem]">พิมพ์ QR</button>
            <a href={img} download="nextopia-survey-qr.png" className={`btn btn-ghost !min-h-10 !px-4 !text-[0.875rem] ${img ? "" : "pointer-events-none opacity-50"}`}>ดาวน์โหลด PNG</a>
            <button onClick={copy} disabled={!url} className="btn btn-ghost !min-h-10 !px-4 !text-[0.875rem]">คัดลอกลิงก์</button>
          </div>
        </div>
      </div>
    </section>
  );
}
