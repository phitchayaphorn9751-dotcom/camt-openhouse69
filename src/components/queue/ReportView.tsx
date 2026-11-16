"use client";
import { useCallback, useEffect, useState } from "react";
import type { Board } from "@/lib/queue";
import { ticketCode } from "@/lib/queue";
import { notify } from "@/lib/toast";
import { Badge, BRANCHES, Hero, IN_DESK, STATUS, gradeText } from "./ui";

export type ReportTicket = {
  event_date: string; branch: string; num: number; status: keyof typeof STATUS; desk_key: string | null; point: string | null;
  created_at: string | null; requested_at: string | null; called_at: string | null; started_at: string | null; finished_at: string | null; repeat_count: number;
  participant: { code: string | null; name: string | null; school: string | null; level: string | null; grade: string | null } | null;
};

const WORK_DAYS = ["2026-11-12", "2026-11-13"];
const TZ = "Asia/Bangkok";
const code = (t: ReportTicket) => ticketCode(t.branch, t.num);
const ms = (iso: string | null) => { const x = Date.parse(iso ?? ""); return Number.isFinite(x) ? x : NaN; };
function actualSeconds(t: ReportTicket) {
  if (t.status !== "done") return null;
  const a = ms(t.started_at), b = ms(t.finished_at);
  return Number.isFinite(a) && Number.isFinite(b) && b >= a ? Math.floor((b - a) / 1000) : null;
}
function fmtDuration(seconds: number | null | undefined) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return "—";
  const sec = Math.max(0, Math.round(seconds));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (h ? h + " ชม. " : "") + m + " นาที " + String(s).padStart(2, "0") + " วิ";
}
function fmtTime(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("th-TH-u-ca-gregory", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(d);
}
const msMinutes = (seconds: number | null) => seconds == null ? "" : (seconds / 60).toFixed(2);
function dateLabel(x: string) {
  const d = new Date(`${x}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? x : d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
function summaries(tickets: ReportTicket[]) {
  const done = tickets.filter((t) => t.status === "done");
  const open = tickets.filter((t) => !["done", "skipped", "cancelled"].includes(t.status)); // skipped = ข้อมูลเก่า นับรวมเป็นยกเลิก
  // ยกเลิก: ก่อนถูกเรียก = น้องกดยกเลิกเองตอนรอ · หลังถูกเรียกแล้ว = เจ้าหน้าที่ยกเลิกเพราะน้องไม่ไปที่โต๊ะ
  const cancelled = tickets.filter((t) => t.status === "cancelled" || t.status === "skipped");
  const voided = cancelled.filter((t) => !!t.called_at).length;
  const valid = done.map(actualSeconds).filter((x): x is number => x !== null), total = valid.reduce((a, b) => a + b, 0);
  return { count: tickets.length, done: done.length, open: open.length, cancelled: cancelled.length, selfCancelled: cancelled.length - voided, voided, total, avg: valid.length ? total / valid.length : null, overTen: valid.filter((x) => x > 600).length };
}
function safeCSVCell(value: unknown) {
  let s = String(value ?? "");
  if (/^[\s]*[=+@\-]/.test(s) && !/^[-]?\d+(\.\d+)?$/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
function downloadCSV(filename: string, rows: unknown[][]) {
  const csv = "﻿" + rows.map((r) => r.map(safeCSVCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify("success", "ส่งออกไฟล์แล้ว", filename);
}

/** หน้ารายงาน / Export (reportUI ของต้นแบบ) คำนวณฝั่งไคลเอนต์จากรายการคิวทุกวัน */
export default function ReportView({ board }: { board: Board }) {
  const [all, setAll] = useState<ReportTicket[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<"day" | "all">("day");
  const [day, setDay] = useState(WORK_DAYS.includes(board.day) ? board.day : WORK_DAYS[0]);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/queue/report", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setAll((await r.json()).tickets as ReportTicket[]); setError(false);
    } catch { setError(true); }
  }, []);
  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") void load(); };
    tick();
    const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, [load]);

  if (!all) return (<><Hero kicker="EVENT REPORT & EXPORT" title="รายงาน Portfolio Clinic" desc="สรุปคิวรายวันและประสิทธิภาพของแต่ละโต๊ะ พร้อมเวลาเริ่ม–สิ้นสุดจริง สามารถส่งออกไฟล์ CSV ที่เปิดใน Excel ได้" /><div className="blank">{error ? "โหลดรายงานไม่สำเร็จ" : "กำลังโหลด..."}</div></>);

  // วันงานตามต้นแบบ + วันอื่นที่มีข้อมูลจริง (เช่น ซ้อมก่อนงาน)
  const days = [...new Set([...WORK_DAYS, ...all.map((t) => t.event_date)])].sort();
  const forDate = (d: string) => all.filter((t) => t.event_date === d);
  const tickets = (filter === "all" ? all : forDate(day));
  const sum = summaries(tickets);
  const allLabel = filter === "all" ? (days.length === 2 ? "12–13 พ.ย. 2569" : `${dateLabel(days[0])} – ${dateLabel(days[days.length - 1])}`) : dateLabel(day);
  const scope = filter === "all" ? `${days[0]}_to_${days[days.length - 1]}` : day;
  const byBranch = BRANCHES.map((b) => ({ id: b.id, data: summaries(tickets.filter((t) => t.branch === b.id)) }));
  const desks = board.desks.map((d) => {
    const assigned = tickets.filter((t) => t.desk_key === d.key), done = assigned.filter((t) => t.status === "done");
    const dur = done.map(actualSeconds).filter((x): x is number => x !== null), total = dur.reduce((a, b) => a + b, 0);
    return { ...d, assigned: assigned.length, done: done.length, cancelled: assigned.filter((t) => t.status === "cancelled" || t.status === "skipped").length, active: assigned.filter((t) => IN_DESK.includes(t.status)).length,
      total, avg: dur.length ? total / dur.length : null, min: dur.length ? Math.min(...dur) : null, max: dur.length ? Math.max(...dur) : null, overTen: dur.filter((x) => x > 600).length };
  });
  const dnum = (k: string | null) => k?.match(/-(\d+)$/)?.[1] ?? "";

  function exportReport(type: "days" | "desks" | "detail") {
    if (type === "days") {
      const head = ["วันที่", "จำนวนบัตรคิวที่ออก", "ให้คำปรึกษาเสร็จ (คิว)", "ยกเลิก (คิว)", "คิวค้าง", "เวลาปรึกษารวม (นาที)", "เฉลี่ยต่อคิว (นาที)", "คิวที่เกิน 10 นาที"];
      const data = days.filter((x) => filter === "all" || x === day).map((d) => { const x = summaries(forDate(d)); return [d, x.count, x.done, x.cancelled, x.open, msMinutes(x.total), msMinutes(x.avg), x.overTen]; });
      return downloadCSV(`portfolio-clinic_daily_${scope}.csv`, [head, ...data]);
    }
    if (type === "desks") {
      const head = ["ช่วงวันที่", "สาขา", "หมายเลขโต๊ะ", "จุดเรียกคิวปัจจุบัน", "คิวที่รับมอบหมาย", "ปรึกษาเสร็จ", "ยกเลิก", "กำลังดำเนินการ", "เวลารวม (นาที)", "เวลาเฉลี่ย (นาที)", "สั้นสุด (นาที)", "นานสุด (นาที)", "คิวเกิน 10 นาที"];
      const data = desks.map((d) => [scope, d.branch, d.num, d.point, d.assigned, d.done, d.cancelled, d.active, msMinutes(d.total), msMinutes(d.avg), msMinutes(d.min), msMinutes(d.max), d.overTen]);
      return downloadCSV(`portfolio-clinic_desks_${scope}.csv`, [head, ...data]);
    }
    const head = ["วันที่", "เลขคิว", "ระดับชั้น", "สาขา", "โต๊ะ", "จุดเรียกคิว", "สถานะ", "รับคิว (เวลาไทย)", "ขอเรียก (เวลาไทย)", "เจ้าหน้าที่เรียก (เวลาไทย)", "เริ่มปรึกษา (เวลาไทย)", "ปรึกษาเสร็จ (เวลาไทย)", "เวลาใช้จริง (นาที)", "เกิน 10 นาทีหรือไม่", "ชื่อ", "โรงเรียน"];
    const data = tickets.map((t) => {
      const sec = actualSeconds(t);
      return [t.event_date, code(t), t.participant?.grade ?? t.participant?.level ?? "", t.branch, dnum(t.desk_key), t.point ?? "", STATUS[t.status], fmtTime(t.created_at), fmtTime(t.requested_at), fmtTime(t.called_at), fmtTime(t.started_at), t.status === "done" ? fmtTime(t.finished_at) : "", msMinutes(sec), sec === null ? "" : sec > 600 ? "ใช่" : "ไม่", t.participant?.name ?? "", t.participant?.school ?? ""];
    });
    downloadCSV(`portfolio-clinic_queue-details_${scope}.csv`, [head, ...data]);
  }

  return (
    <>
      <Hero kicker="EVENT REPORT & EXPORT" title="รายงาน Portfolio Clinic" desc="สรุปคิวรายวันและประสิทธิภาพของแต่ละโต๊ะ พร้อมเวลาเริ่ม–สิ้นสุดจริง สามารถส่งออกไฟล์ CSV ที่เปิดใน Excel ได้" />
      <div className="card pad">
        <div className="row between">
          <h2 className="section-title">เลือกช่วงเวลาของรายงาน</h2>
          <div className="report-filter">
            <button className={filter === "day" ? "active" : ""} onClick={() => setFilter("day")}>วันที่เลือก</button>
            <select aria-label="วันจัดงาน" value={day} onChange={(e) => { setDay(e.target.value); setFilter("day"); }}>
              {days.map((d) => <option key={d} value={d}>{dateLabel(d)}</option>)}
            </select>
            <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>{days.length === 2 ? "รวม 2 วัน" : "รวมทุกวัน"}</button>
          </div>
        </div>
        <div className="report-actions">
          <button className="btn primary" onClick={() => exportReport("days")}>↓ รายงานรายวัน .CSV</button>
          <button className="btn purple" onClick={() => exportReport("desks")}>↓ ผลงานแต่ละโต๊ะ .CSV</button>
          <button className="btn outline" onClick={() => exportReport("detail")}>↓ รายการคิวพร้อมเวลา .CSV</button>
        </div>
      </div>
      <div className="report-grid">
        <div className="card pad"><small className="helper">บัตรคิวที่ออก</small><div className="report-value">{sum.count}</div><small className="helper">{days.length > 1 && filter === "all" ? days.map((d) => `${dateLabel(d).replace(/ \d{4}$/, "")} ${forDate(d).length}`).join(" · ") : "ทั้งหมดในช่วงที่เลือก"}</small></div>
        <div className="card pad"><small className="helper">ปรึกษาจริง</small><div className="report-value" style={{ color: "var(--good)" }}>{sum.done}</div><small className="helper">ร้อยละ {sum.count ? Math.round((sum.done / sum.count) * 100) : 0} ของบัตรคิว</small></div>
        <div className="card pad"><small className="helper">ยกเลิกคิว</small><div className="report-value" style={{ color: "#b91c1c" }}>{sum.cancelled}</div><small className="helper">{sum.open > 0 ? `ค้างสถานะรอเรียก ${sum.open} ใบ` : "ไม่มีคิวค้าง"}</small></div>
        <div className="card pad"><small className="helper">เวลาปรึกษาเฉลี่ย</small><div className="report-value">{sum.avg == null ? "—" : `${(sum.avg / 60).toFixed(1)} นาที`}</div><small className="helper">เกิน 10 นาที {sum.overTen} จาก {sum.done} คิว</small></div>
      </div>
      <section className="card pad" style={{ marginTop: 14 }}>
        <div className="row between"><h2 className="section-title">จำนวนคิวแยกตามสาขา</h2><span className="helper">ครบ 5 สาขา</span></div>
        <div className="table-wrap"><table className="table report-table">
          <thead><tr><th>สาขา</th><th>บัตรคิวที่ออก</th><th>ปรึกษาจริง</th><th>ยกเลิกคิว</th></tr></thead>
          <tbody>
            {byBranch.map((b) => <tr key={b.id}><td><b>{b.id}</b> <span className="helper">{BRANCHES.find((x) => x.id === b.id)?.name}</span></td><td>{b.data.count}</td><td>{b.data.done}</td><td>{b.data.cancelled}</td></tr>)}
            <tr style={{ fontWeight: 800 }}><td>รวม</td><td>{sum.count}</td><td>{sum.done}</td><td>{sum.cancelled}</td></tr>
          </tbody>
        </table></div>
        <p className="helper" style={{ marginTop: 10 }}>นับเป็นบัตรคิว ไม่ใช่จำนวนคนไม่ซ้ำ · “ยกเลิกคิว” รวมคิวที่น้องยกเลิกเอง {sum.selfCancelled} และคิวที่เรียกแล้วแต่น้องไม่ไปที่โต๊ะ {sum.voided}</p>
      </section>
      <section className="card pad" style={{ marginTop: 14 }}>
        <h2 className="section-title">รายงานแยกรายวัน</h2><p className="sub">วันที่ยังไม่มีคิวจะแสดงค่า 0</p>
        <div className="table-wrap"><table className="table report-table">
          <thead><tr><th>วันที่</th><th>บัตรคิวที่ออก</th><th>ปรึกษาจริง</th><th>ยกเลิก</th></tr></thead>
          <tbody>{days.map((d) => { const r = summaries(forDate(d)); return <tr key={d}><td>{dateLabel(d)}</td><td>{r.count}</td><td>{r.done}</td><td>{r.cancelled}</td></tr>; })}</tbody>
        </table></div>
      </section>
      <section className="card pad" style={{ marginTop: 14 }}>
        <div className="row between"><div><h2 className="section-title">ผลงานรายโต๊ะ · {allLabel}</h2><p className="sub" style={{ marginBottom: 0 }}>จำนวนรับมอบหมาย ≠ จำนวนให้คำปรึกษาสำเร็จ; รายงานแยกทั้งสองค่า</p></div><span className="badge serving">{desks.length} โต๊ะ</span></div>
        <div className="table-wrap"><table className="table report-table">
          <thead><tr><th>สาขา</th><th>โต๊ะ</th><th>คิวที่รับมอบหมาย</th><th>ปรึกษาเสร็จ</th><th>ยกเลิก</th><th>กำลังดำเนินการ</th><th>เวลาปรึกษารวม</th><th>เฉลี่ย/คิว</th><th>เกิน 10 นาที</th></tr></thead>
          <tbody>{desks.map((d) => <tr key={d.key}><td><span className={`b-${d.branch}`}><span className="branch-dot" /></span>{d.branch}</td><td>โต๊ะ {d.num}</td><td>{d.assigned}</td><td><b>{d.done}</b></td><td>{d.cancelled}</td><td>{d.active}</td><td>{fmtDuration(d.total)}</td><td>{fmtDuration(d.avg)}</td><td>{d.overTen}</td></tr>)}</tbody>
        </table></div>
      </section>
      <section className="card pad" style={{ marginTop: 14 }}>
        <div className="row between"><div><h2 className="section-title">ประวัติการให้คำปรึกษารายคิว</h2><p className="sub" style={{ marginBottom: 0 }}>ดูเวลาเริ่ม–เสร็จและเวลาที่ใช้จริงของแต่ละโต๊ะ</p></div><span className="badge">{tickets.length} รายการ</span></div>
        <div className="table-wrap"><table className="table report-table">
          <thead><tr><th>วัน</th><th>หมายเลขคิว</th><th>ระดับชั้น</th><th>สาขา</th><th>โต๊ะ</th><th>เริ่มปรึกษา</th><th>เสร็จสิ้น</th><th>เวลาใช้จริง</th><th>สถานะ</th><th>ผู้เข้าร่วม</th></tr></thead>
          <tbody>{tickets.length ? tickets.map((t) => (
            <tr key={`${t.event_date}-${code(t)}`}><td>{dateLabel(t.event_date)}</td><td><b>{code(t)}</b></td><td>{gradeText(t.participant?.grade ?? t.participant?.level)}</td><td>{t.branch}</td><td>{t.desk_key ? "โต๊ะ " + dnum(t.desk_key) : "—"}</td><td>{fmtTime(t.started_at)}</td><td>{fmtTime(t.status === "done" ? t.finished_at : null)}</td><td>{fmtDuration(actualSeconds(t))}</td><td><Badge status={t.status} /></td><td>{t.participant?.name ?? "—"}</td></tr>
          )) : <tr><td colSpan={10} style={{ textAlign: "center", color: "var(--muted)", padding: 22 }}>ยังไม่มีคิวในช่วงวันที่เลือก</td></tr>}</tbody>
        </table></div>
      </section>
    </>
  );
}
