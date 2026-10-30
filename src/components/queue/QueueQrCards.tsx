/* eslint-disable @next/next/no-img-element -- QR เป็น data URL สร้างในเครื่อง */
"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BRANCHES } from "@/lib/queue";
import { notify } from "@/lib/toast";

type Item = { branch: string; url: string; img: string };

/** QR รับคิวของแต่ละสาขา สำหรับพิมพ์ติดที่โต๊ะ/หน้าห้อง: น้องสแกนที่หน้างานเท่านั้นถึงจะรับคิวได้ */
export default function QueueQrCards() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const r = await fetch("/api/queue/qr", { cache: "no-store" });
        if (!r.ok) return;
        const list: { branch: string; token: string }[] = await r.json();
        const out = await Promise.all(list.map(async (x) => {
          const url = `${location.origin}/q/${x.token}`;
          return { branch: x.branch, url, img: await QRCode.toDataURL(url, { margin: 2, width: 900, errorCorrectionLevel: "M" }) };
        }));
        if (!off) setItems(out);
      } catch { /* ลองใหม่เมื่อเปิดหน้านี้อีกครั้ง */ }
    })();
    return () => { off = true; };
  }, []);

  function print(only?: string) {
    const list = only ? items.filter((i) => i.branch === only) : items;
    const w = window.open("", "_blank");
    if (!w) { notify("warn", "เปิดหน้าพิมพ์ไม่ได้", "กรุณาอนุญาตป๊อปอัปของเบราว์เซอร์แล้วลองใหม่"); return; }
    const pages = list.map((i) => {
      const b = BRANCHES.find((x) => x.id === i.branch)!;
      return `<section style="page-break-after:always;text-align:center;padding:40px"><h1 style="font-size:54px;margin:0;color:${b.ink}">${b.id}</h1><p style="font-size:24px;margin:4px 0 0">${b.name}</p><h2 style="font-size:34px;margin:26px 0 0">สแกนเพื่อรับคิวปรึกษาพอร์ต</h2><img src="${i.img}" style="width:520px;height:520px;margin:20px auto;display:block"><p style="font-size:20px;color:#475569">เข้าสู่ระบบด้วย Google แล้วสแกนด้วยกล้องมือถือ หรือเมนู “สแกน” ในเว็บ</p><p style="font-size:16px;color:#94a3b8">CAMT Nextopia · Portfolio Clinic</p></section>`;
    }).join("");
    w.document.write(`<!doctype html><meta charset="utf-8"><title>QR รับคิว</title><body style="font-family:Sarabun,system-ui,sans-serif;margin:0">${pages}<script>window.onload=function(){setTimeout(function(){window.print()},400)}<\/script>`);
    w.document.close();
  }

  return (
    <section className="card pad" style={{ marginTop: 15 }}>
      <div className="pane-header">
        <div>
          <h2 className="section-title">QR รับคิวหน้างาน</h2>
          <p className="sub" style={{ margin: 0 }}>พิมพ์ไปติดที่โต๊ะแต่ละสาขา น้องต้องมาสแกนหน้างานเท่านั้นถึงจะได้คิว (ในเว็บไม่มีปุ่มรับคิว) · ต้องเช็คอินก่อน</p>
        </div>
        <div className="button-row"><button className="btn primary small" disabled={!items.length} onClick={() => print()}>พิมพ์ครบ 5 สาขา</button></div>
      </div>
      <div className="report-breakdown" style={{ marginTop: 0 }}>
        {BRANCHES.map((b) => {
          const it = items.find((i) => i.branch === b.id);
          return (
            <div key={b.id} className={`report-branch b-${b.id}`} style={{ textAlign: "center" }}>
              <strong><span className="branch-dot" />{b.id}</strong>
              <div style={{ margin: "10px auto", maxWidth: 150, background: "#fff", padding: 6, borderRadius: 10 }}>
                {it ? <img src={it.img} alt={`QR รับคิว ${b.id}`} style={{ display: "block", width: "100%" }} /> : <div style={{ aspectRatio: "1", background: "#eee", borderRadius: 6 }} />}
              </div>
              <div className="button-row" style={{ justifyContent: "center" }}>
                <button className="btn outline small" disabled={!it} onClick={() => print(b.id)}>พิมพ์</button>
                {it && <a className="btn outline small" href={it.img} download={`nextopia-queue-${b.id}.png`}>PNG</a>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
