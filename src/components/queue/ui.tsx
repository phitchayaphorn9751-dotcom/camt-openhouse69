"use client";
import { useEffect, useState } from "react";
import type { Board, BoardTicket, QStatus } from "@/lib/queue";
import { BRANCHES, branchOf } from "@/lib/queue";
import "./queue.css";

/** ข้อความสถานะตามต้นแบบ */
export const STATUS: Record<QStatus, string> = {
  waiting: "รอเรียก", requested: "รอเจ้าหน้าที่ประกาศ", called: "เรียกแล้ว", serving: "กำลังปรึกษา",
  done: "เสร็จสิ้น", skipped: "ไม่มารับคิว", cancelled: "ยกเลิก",
};
export const IN_DESK: QStatus[] = ["requested", "called", "serving"];
export const deskNum = (k: string | null | undefined) => k?.match(/-(\d+)$/)?.[1] ?? "—";
export const tstamp = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "—";
export const branchName = (id: string) => branchOf(id)?.name ?? id;
export const gradeText = (g: string | null | undefined) => g || "—";

export function Hero({ kicker, title, desc }: { kicker: string; title: string; desc?: string }) {
  return <section className="hero"><div><div className="eyebrow">{kicker}</div><h1>{title}</h1>{desc && <p>{desc}</p>}</div></section>;
}
export function Badge({ status }: { status: QStatus }) { return <span className={`badge ${status}`}>{STATUS[status]}</span>; }
export function Blank({ emoji, children }: { emoji: string; children: React.ReactNode }) {
  return <div className="blank"><span className="emoji">{emoji}</span>{children}</div>;
}

export function elapsedText(since: string | null, now: number) {
  if (!since) return "00:00";
  const s = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
export function LiveElapsed({ since }: { since: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return <div className="live-elapsed"><strong>{elapsedText(since, now)}</strong><small>เวลาปรึกษาจริง (เป้าหมายประมาณ 10 นาที)</small></div>;
}

const dateLabelOf = (day: string) => {
  const d = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase();
};

/** บัตรคิวแบบต้นแบบ (ticketCard) สำหรับคิวหนึ่งใบ */
export function TicketCard({ t, board }: { t: BoardTicket; board: Board }) {
  const before = board.tickets.filter((x) => x.branch === t.branch && x.status === "waiting" && x.queued_at < t.queued_at).length;
  const dn = deskNum(t.desk_key);
  const hint =
    t.status === "waiting" ? <>มีคิวรอก่อนหน้า <b>{before}</b> คิว</> :
    t.status === "requested" ? <>โต๊ะปรึกษากำลังส่งเลขคิวให้เจ้าหน้าที่เรียก</> :
    t.status === "called" ? <>เจ้าหน้าที่ประกาศเรียกแล้ว · โปรดไปที่ <b>โต๊ะ {dn}</b></> :
    t.status === "serving" ? "กำลังรับคำปรึกษา" : t.status === "done" ? "รับคำปรึกษาเรียบร้อยแล้ว" : "คิวนี้ถูกข้ามหรือยกเลิก";
  return (
    <article className={`student-ticket b-${t.branch}`}>
      <div className="sticket-top"><span>CAMT PORTFOLIO CLINIC</span><span className="sticket-date">{dateLabelOf(board.day)}</span></div>
      <div className="sticket-small">หมายเลขคิวของคุณ</div>
      <div className="sticket-num">{t.code}</div>
      <div className="sticket-status">● {STATUS[t.status]}</div>
      <div className="sticket-separator" />
      <div className="sticket-info">
        <div><span>ระดับชั้น</span><b>{gradeText(t.grade)}</b></div>
        <div><span>สาขาที่ปรึกษา</span><b>{t.branch}</b></div>
        <div><span>โต๊ะปรึกษา</span><b>{t.desk_key ? `โต๊ะ ${dn}` : "รอเรียก"}</b></div>
      </div>
      <div className="sticket-note">{hint}<br /><span>เจ้าหน้าที่จะเรียกคิวด้วยเสียง กรุณารอในบริเวณจุดเรียกคิว</span></div>
    </article>
  );
}

export { BRANCHES };
