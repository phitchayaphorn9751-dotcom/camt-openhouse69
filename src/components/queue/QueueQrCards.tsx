/* eslint-disable @next/next/no-img-element -- QR เป็น data URL สร้างในเครื่อง */
"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { notify } from "@/lib/toast";

/** QR รับคิวใบเดียวสำหรับทุกสาขา (พิมพ์ติดหน้างาน): น้องสแกนแล้วเลือกสาขาเอง · ต้องสแกนที่หน้างานเท่านั้นถึงจะรับคิวได้ */
export default function QueueQrCards() {
  const [img, setImg] = useState("");
  const [url, setUrl] = useState("");

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const r = await fetch("/api/queue/qr", { cache: "no-store" });
        if (!r.ok) return;
        const { token } = await r.json();
        const u = `${location.origin}/q/${token}`;
        const data = await QRCode.toDataURL(u, { margin: 2, width: 900, errorCorrectionLevel: "M" });
        if (!off) { setUrl(u); setImg(data); }
      } catch { /* ลองใหม่เมื่อเปิดหน้านี้อีกครั้ง */ }
    })();
    return () => { off = true; };
  }, []);

  function print() {
    const w = window.open("", "_blank");
    if (!w) { notify("warn", "เปิดหน้าพิมพ์ไม่ได้", "กรุณาอนุญาตป๊อปอัปของเบราว์เซอร์แล้วลองใหม่"); return; }
    w.document.write(`<!doctype html><meta charset="utf-8"><title>QR รับคิว</title><body style="font-family:Sarabun,system-ui,sans-serif;margin:0;text-align:center;padding:40px"><h1 style="font-size:52px;margin:0;color:#e8501a">รับคิวปรึกษาพอร์ต</h1><p style="font-size:26px;margin:6px 0 0">CAMT Portfolio Clinic</p><img src="${img}" style="width:560px;height:560px;margin:22px auto;display:block"><h2 style="font-size:32px;margin:0">สแกน QR แล้วเลือกสาขาที่อยากปรึกษา</h2><p style="font-size:20px;color:#475569">เข้าสู่ระบบด้วย Google แล้วสแกนด้วยกล้องมือถือ หรือเมนู “สแกน” ในเว็บ</p><p style="font-size:16px;color:#94a3b8">SE · ANI · MMIT · DG · DII</p><script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script>`);
    w.document.close();
  }

  return (
    <section className="card pad" style={{ marginTop: 15 }}>
      <div className="pane-header">
        <div>
          <h2 className="section-title">QR รับคิวหน้างาน (ใบเดียวทุกสาขา)</h2>
          <p className="sub" style={{ margin: 0 }}>พิมพ์ไปติดหน้างาน น้องสแกนแล้วเลือกสาขาเอง · ต้องสแกนที่หน้างานเท่านั้นถึงจะรับคิวได้ (ในเว็บไม่มีปุ่มรับคิวตรงๆ) · ต้องเช็คอินก่อน</p>
        </div>
      </div>
      <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ width: 200, background: "#fff", padding: 8, borderRadius: 12 }}>
          {img ? <img src={img} alt="QR รับคิว" style={{ display: "block", width: "100%" }} /> : <div style={{ aspectRatio: "1", background: "#eee", borderRadius: 6 }} />}
        </div>
        <div className="button-row">
          <button className="btn primary small" disabled={!img} onClick={print}>พิมพ์ QR</button>
          {img && <a className="btn outline small" href={img} download="nextopia-queue-qr.png">ดาวน์โหลด PNG</a>}
          {url && <button className="btn outline small" onClick={() => navigator.clipboard?.writeText(url).then(() => notify("success", "คัดลอกลิงก์แล้ว"))}>คัดลอกลิงก์</button>}
        </div>
      </div>
    </section>
  );
}
