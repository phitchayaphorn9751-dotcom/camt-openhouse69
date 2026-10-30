"use client";
import Link from "next/link";
import { useState } from "react";
import { BRANCHES, STATUS_TEXT, type MyQueue } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";
import "./queue/queue.css";

type Props = { queue: MyQueue; onChange: () => Promise<void> };

const dateLabel = () => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Bangkok" }).format(new Date()).toUpperCase();

/** เนื้อหาแถว "รับคิวปรึกษาพอร์ต": เลือกสาขา → ได้ตั๋วคิว → ดูสถานะสด ๆ (ไม่บังคับ น้องเลือกทำหรือไม่ก็ได้) · สไตล์ตามต้นแบบ Portfolio Clinic */
export default function QueuePanel({ queue, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const t = queue.ticket;
  const active = !!t && ["waiting", "requested", "called", "serving"].includes(t.status);

  async function call(body: object, okTitle: string, okText?: string) {
    setBusy(true);
    try {
      const r = await fetch("/api/queue/ticket", { method: "PATCH", body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { notify("error", "ทำรายการไม่สำเร็จ", j.error); return; }
      notify("success", okTitle, okText);
      await onChange();
    } finally { setBusy(false); }
  }

  async function cancel() {
    if (!t) return;
    if (await confirmDialog("ยกเลิกคิวนี้?", "คุณจะเสียลำดับในคิว แต่รับคิวใหม่ได้ภายหลัง", { highlight: t.code, okLabel: "ยกเลิกคิว", danger: true })) {
      await call({ id: t.id, action: "cancel" }, "ยกเลิกคิวแล้ว");
    }
  }

  if (active && t) {
    const msg =
      t.status === "waiting" ? <>มีคิวรอก่อนหน้า <b>{t.ahead}</b> คิว</> :
      t.status === "requested" ? <>โต๊ะปรึกษากำลังส่งเลขคิวให้เจ้าหน้าที่เรียก <b>เตรียมตัวได้เลย</b></> :
      t.status === "called" ? <>เจ้าหน้าที่ประกาศเรียกแล้ว · โปรดไปที่ <b>โต๊ะ {t.deskNum ?? "—"}</b></> :
      <>กำลังรับคำปรึกษาที่ <b>โต๊ะ {t.deskNum ?? "—"}</b></>;
    return (
      <div className="qp qp-embed px-4 pb-4 pt-1">
        <article className={`student-ticket b-${t.branch}`}>
          <div className="sticket-top"><span>CAMT PORTFOLIO CLINIC</span><span className="sticket-date">{dateLabel()}</span></div>
          <div className="sticket-small">หมายเลขคิวของคุณ</div>
          <div className="sticket-num">{t.code}</div>
          <div className="sticket-status">● {STATUS_TEXT[t.status]}</div>
          <div className="sticket-separator" />
          <div className="sticket-info">
            <div><span>สาขาที่ปรึกษา</span><b>{t.branch}</b></div>
            <div><span>โต๊ะปรึกษา</span><b>{t.deskNum ? `โต๊ะ ${t.deskNum}` : "รอเรียก"}</b></div>
            <div><span>คิวก่อนหน้า</span><b>{t.status === "waiting" ? t.ahead : "—"}</b></div>
          </div>
          <div className="sticket-note">{msg}<br /><span>เจ้าหน้าที่จะเรียกคิวด้วยเสียง กรุณารอในบริเวณจุดเรียกคิว</span></div>
        </article>
        <div className="student-footnote">🔔 ไม่ต้องเปิดเสียงแจ้งเตือนจากเว็บไซต์ เจ้าหน้าที่หน้าห้องจะเรียกคิวให้ได้ยิน</div>
        {t.status === "waiting" && <button type="button" disabled={busy} onClick={cancel} className="mx-auto mt-1 block text-[0.8125rem] font-semibold text-red-600 underline">ยกเลิกคิว</button>}
      </div>
    );
  }

  return (
    <div className="qp qp-embed px-4 pb-4 pt-1">
      {t?.status === "skipped" && (
        <div className="demo-note" style={{ marginBottom: 14, textAlign: "center" }}>
          คิว <b>{t.code}</b> ถูกข้ามเพราะยังไม่มาที่โต๊ะ ถ้ายังต้องการปรึกษา กดคืนเข้าคิวได้ (ไปต่อท้ายแถว)
          <button type="button" disabled={busy} onClick={() => call({ id: t.id, action: "requeue" }, "คืนเข้าคิวแล้ว", "ต่อท้ายแถวของสาขา")} className="btn primary" style={{ marginTop: 10, width: "100%" }}>คืนเข้าคิว {t.code}</button>
        </div>
      )}
      {t?.status === "done" && <p className="tip" style={{ marginBottom: 14, textAlign: "center", fontWeight: 800 }}>✓ ปรึกษา {t.code} เสร็จแล้ว อยากคุยสาขาอื่นต่อ สแกน QR ที่โต๊ะสาขานั้นได้เลย</p>}
      <div className="student-intro" style={{ marginBottom: 14, textAlign: "center" }}>
        <b>สแกน QR ที่โต๊ะสาขาเพื่อรับคิว</b>
        <p>อยากปรึกษาพอร์ตสาขาไหน ไปที่โต๊ะสาขานั้นแล้วสแกน QR ที่ติดไว้ · รับได้ครั้งละ 1 คิว (ต้องสแกนที่หน้างานเท่านั้น)</p>
      </div>
      <div className="student-branches">
        {BRANCHES.map((b) => (
          <div key={b.id} className={`student-branch b-${b.id}`} style={{ cursor: "default" }}>
            <span className="student-branch-code">{b.id}</span>
            <span className="student-branch-name">{b.name}<span style={{ display: "block", marginTop: 2 }}>รอ {queue.waiting[b.id] ?? 0} คิว</span></span>
          </div>
        ))}
      </div>
      <div style={{ height: 16 }} />
      <Link href="/my/scan" className="student-submit">📷 เปิดกล้องสแกนรับคิว</Link>
    </div>
  );
}
