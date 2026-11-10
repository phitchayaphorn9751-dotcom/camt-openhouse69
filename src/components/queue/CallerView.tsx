"use client";
import { useEffect, useRef, useState } from "react";
import type { Board, BoardTicket } from "@/lib/queue";
import { confirmDialog } from "@/lib/toast";
import { Badge, Blank, Hero, deskNum, tstamp } from "./ui";
import { beep } from "./useBoard";

const KEY = "oh_point";
type Act = (action: string, extra?: { id?: string; desk?: string }) => Promise<boolean>;

/** หน้าจุดเรียกคิวหน้าห้อง (callerUI ของต้นแบบ) */
export default function CallerView({ board, act }: { board: Board; act: Act }) {
  const [point, setPoint] = useState<"A" | "B">("A");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v === "A" || v === "B") setPoint(v); } catch { /* ไม่มี storage */ } }, []);

  const req = (p: string) => board.tickets.filter((t) => t.status === "requested" && t.point === p).sort((a, b) => (a.requested_at ?? "").localeCompare(b.requested_at ?? ""));
  const pending = req(point);
  const recent = board.tickets.filter((t) => t.status === "called" && t.point === point).sort((a, b) => (b.called_at ?? "").localeCompare(a.called_at ?? ""));
  const skipped = board.tickets.filter((t) => t.status === "skipped");
  // คิวที่ปรึกษาจบแล้วของจุดนี้ (บอร์ดเก็บเฉพาะที่จบภายใน 1 ชั่วโมงล่าสุด)
  const passed = board.tickets.filter((t) => t.status === "done" && t.point === point).sort((a, b) => (b.finished_at ?? "").localeCompare(a.finished_at ?? ""));

  // มีคำขอใหม่เข้ามา → เสียง + สั่นเตือน
  const seen = useRef<number | null>(null);
  const n = pending.length;
  useEffect(() => {
    if (seen.current !== null && n > seen.current) beep();
    seen.current = n;
  }, [n]);

  function choose(p: "A" | "B") { setPoint(p); seen.current = null; try { localStorage.setItem(KEY, p); } catch { /* ไม่มี storage */ } }
  async function skip(t: BoardTicket) {
    if (await confirmDialog("ข้ามคิวนี้?", "ยังไม่มีน้องมาที่โต๊ะ ระบบจะเก็บไว้ในรายการข้ามคิว และคืนเข้าคิวได้ภายหลัง", { highlight: `${t.code} · ${t.name}`, okLabel: "ข้ามคิว", danger: true })) await act("skip", { id: t.id });
  }
  const branchesOf = (p: string) => [...new Set(board.desks.filter((d) => d.point === p).map((d) => d.branch))].join(", ") || "—";

  return (
    <>
      <Hero kicker="FOR QUEUE CALLERS" title="หน้าจุดเรียกคิวหน้าห้อง" />
      <div className="layout">
        <aside className="card pad">
          <h2 className="section-title">เลือกจุดประจำการ</h2>
          <select className="input" aria-label="จุดประจำการ" value={point} onChange={(e) => choose(e.target.value as "A" | "B")}>
            <option value="A">📣 จุด A</option>
            <option value="B">📣 จุด B</option>
          </select>
          <div className="hr" />
          <div className="point-heading"><span className="sub" style={{ margin: 0 }}>คำขอจุด A</span><span className="point-label">{req("A").length} คิว</span></div>
          <div style={{ height: 12 }} />
          <div className="point-heading"><span className="sub" style={{ margin: 0 }}>คำขอจุด B</span><span className="point-label">{req("B").length} คิว</span></div>
          <div className="hr" />
          <p className="helper">การแบ่งจุดปัจจุบัน:<br /><b>จุด A:</b> {branchesOf("A")}<br /><b>จุด B:</b> {branchesOf("B")}<br />แอดมินปรับแต่ละโต๊ะแยกกันได้ในหน้าตั้งค่า</p>
        </aside>
        <section>
          <div className="card pad">
            <div className="pane-header">
              <div><h2 className="section-title">📣 จุดเรียกคิว {point}</h2><p className="sub" style={{ margin: 0 }}>คำขอใหม่จากโต๊ะที่รับผิดชอบ เรียงก่อน–หลังตามเวลาที่ขอ</p></div>
              <span className="badge requested">{pending.length} รอประกาศ</span>
            </div>
            <div className="list">
              {pending.length ? pending.map((t, i) => (
                <article key={t.id} className={`call-card ${i === 0 ? "new" : ""}`}>
                  <div className="row between"><span className="seq">คำขออันดับ {i + 1}</span><Badge status={t.status} /></div>
                  <div className="call-title">{t.code}</div>
                  <div className="detail">สาขา <b>{t.branch}</b> · <b>โต๊ะ {deskNum(t.desk_key)}</b> · ขอเมื่อ {tstamp(t.requested_at)}<br />{t.name}{t.school ? ` · ${t.school}` : ""}</div>
                  <div className="tip" style={{ marginBottom: 12 }}>พูดว่า “ขอเชิญคิว {t.code} สาขา {t.branch} ที่โต๊ะ {deskNum(t.desk_key)} ค่ะ/ครับ”</div>
                  <button className="btn primary" onClick={() => void act("announce", { id: t.id })}>📢 เรียกด้วยเสียงแล้ว · ยืนยัน</button>
                </article>
              )) : <Blank emoji="🔔"><b>ยังไม่มีคำขอเรียกคิวที่จุด {point}</b><br />เมื่อรุ่นพี่กด “ขอเรียกคิวถัดไป” รายการจะปรากฏที่นี่</Blank>}
            </div>
          </div>
          <div className="card pad" style={{ marginTop: 15 }}>
            <h2 className="section-title">คิวที่เพิ่งเรียกไป</h2>
            <p className="sub">กดเรียกซ้ำได้หากนักเรียนยังไม่เดินมาที่โต๊ะ หรือข้ามคิวหากไม่มีใครมา</p>
            {recent.length ? (
              <div className="list">{recent.map((t) => (
                <div className="list-row" key={t.id}>
                  <div><b>{t.code}</b> <span className="helper">โต๊ะ {deskNum(t.desk_key)} · {t.branch} · {tstamp(t.called_at)}{t.repeat_count ? ` · เรียกซ้ำ ${t.repeat_count}` : ""}</span></div>
                  <div className="button-row">
                    <button className="btn outline small" onClick={() => void act("repeat", { id: t.id })}>เรียกซ้ำ</button>
                    <button className="btn danger small" onClick={() => void skip(t)}>ข้าม</button>
                  </div>
                </div>
              ))}</div>
            ) : <p className="empty-small">ยังไม่มีคิวที่เรียกแล้ว</p>}
          </div>
          <div className="card pad" style={{ marginTop: 15 }}>
            <h2 className="section-title">คิวที่ผ่านไปแล้ว</h2>
            <p className="sub">คิวที่ปรึกษาเสร็จแล้วของจุด {point} ภายใน 1 ชั่วโมงล่าสุด ไว้เช็คว่าคิวไหนจบไปแล้ว</p>
            {passed.length ? (
              <div className="list">{passed.slice(0, 20).map((t) => (
                <div className="list-row" key={t.id}>
                  <div><b>{t.code}</b> <span className="helper">{t.name} · โต๊ะ {deskNum(t.desk_key)} · {t.branch} · จบ {tstamp(t.finished_at)}</span></div>
                  <Badge status={t.status} />
                </div>
              ))}</div>
            ) : <p className="empty-small">ยังไม่มีคิวที่จบแล้ว</p>}
          </div>
          <div className="card pad" style={{ marginTop: 15 }}>
            <h2 className="section-title">คิวที่ถูกข้าม</h2>
            <p className="sub">กดคืนเข้าคิวเพื่อให้ไปต่อท้ายแถวของสาขา</p>
            {skipped.length ? (
              <div className="list">{skipped.map((t) => (
                <div className="list-row" key={t.id}>
                  <div><b>{t.code}</b> <span className="helper">{t.name} · {t.branch} · {tstamp(t.finished_at)}</span></div>
                  <button className="btn outline small" onClick={() => void act("requeue", { id: t.id })}>คืนเข้าคิว</button>
                </div>
              ))}</div>
            ) : <p className="empty-small">ไม่มีคิวที่ถูกข้าม</p>}
          </div>
        </section>
      </div>
    </>
  );
}
