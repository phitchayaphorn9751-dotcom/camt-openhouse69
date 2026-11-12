"use client";
import { useEffect, useRef, useState } from "react";
import type { Board, BoardTicket } from "@/lib/queue";
import { confirmDialog } from "@/lib/toast";
import { BRANCHES, Badge, Blank, Hero, branchName, deskNum, tstamp } from "./ui";
import { beep } from "./useBoard";

const KEY = "oh_point";
type Act = (action: string, extra?: { id?: string; desk?: string }) => Promise<boolean>;

/** หน้าจุดเรียกคิวหน้าห้อง (callerUI ของต้นแบบ) */
export default function CallerView({ board, act }: { board: Board; act: Act }) {
  const [pick, setPick] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { setPick(localStorage.getItem(KEY) ?? ""); } catch { /* ไม่มี storage */ } }, []);
  const current = board.points.find((p) => p.id === pick) ?? board.points[0];
  const point = current?.id ?? "";
  // จุดหนึ่งเห็นคำขอของทุกสาขาที่ดูแล (อิงสาขาของคิว จึงตามการตั้งค่าล่าสุดเสมอ)
  const inPoint = (t: BoardTicket) => !!current && current.branches.includes(t.branch);
  const req = (p: { branches: string[] }) => board.tickets.filter((t) => t.status === "requested" && p.branches.includes(t.branch)).sort((a, b) => (a.requested_at ?? "").localeCompare(b.requested_at ?? ""));
  const pending = current ? req(current) : [];
  const recent = board.tickets.filter((t) => t.status === "called" && inPoint(t)).sort((a, b) => (b.called_at ?? "").localeCompare(a.called_at ?? ""));
  async function voidTicket(t: BoardTicket) {
    if (await confirmDialog("ยกเลิกคิวนี้?", "เรียกแล้วแต่น้องไม่ไปที่โต๊ะ ระบบจะยกเลิกคิวและปล่อยโต๊ะให้รุ่นพี่ขอคิวถัดไป น้องสแกนรับคิวใหม่ได้ภายหลัง", { highlight: `${t.code} · ${t.name}`, okLabel: "ยกเลิกคิว", danger: true })) await act("void", { id: t.id });
  }
  const colorOf = (id: string) => BRANCHES.find((b) => b.id === id);
  const bstyle = (id: string) => { const b = colorOf(id); return { "--bc": b?.color ?? "#7744b4", "--bi": b?.ink ?? "#653393" } as React.CSSProperties; };
  // น้องๆ ที่รอคิวอยู่ (รุ่นพี่ยังไม่กดขอคิวถัดไป) แยกตามสาขา เรียงตามเวลารับคิว
  const waitingBy = BRANCHES.map((b) => ({ b, list: board.tickets.filter((t) => t.status === "waiting" && t.branch === b.id).sort((x, y) => x.queued_at.localeCompare(y.queued_at)) })).filter((g) => g.list.length);
  const waitingTotal = waitingBy.reduce((n, g) => n + g.list.length, 0);
  const nowMs = Date.parse(board.at);
  const waitMin = (iso: string) => Math.max(0, Math.floor((nowMs - Date.parse(iso)) / 60000));
  const skipped = board.tickets.filter((t) => t.status === "skipped");
  // คิวที่ปรึกษาจบแล้วของจุดนี้ (บอร์ดเก็บเฉพาะที่จบภายใน 1 ชั่วโมงล่าสุด)
  const passed = board.tickets.filter((t) => t.status === "done" && inPoint(t)).sort((a, b) => (b.finished_at ?? "").localeCompare(a.finished_at ?? ""));

  // มีคำขอใหม่เข้ามา → เสียง + สั่นเตือน
  const seen = useRef<number | null>(null);
  const n = pending.length;
  useEffect(() => {
    if (seen.current !== null && n > seen.current) beep();
    seen.current = n;
  }, [n]);

  function choose(p: string) { setPick(p); seen.current = null; try { localStorage.setItem(KEY, p); } catch { /* ไม่มี storage */ } }
  async function skip(t: BoardTicket) {
    if (await confirmDialog("ข้ามคิวนี้?", "ยังไม่มีน้องมาที่โต๊ะ ระบบจะเก็บไว้ในรายการข้ามคิว และคืนเข้าคิวได้ภายหลัง", { highlight: `${t.code} · ${t.name}`, okLabel: "ข้ามคิว", danger: true })) await act("skip", { id: t.id });
  }

  return (
    <>
      <Hero kicker="FOR QUEUE CALLERS" title="หน้าจุดเรียกคิวหน้าห้อง" />
      <div className="layout">
        <aside className="card pad">
          <h2 className="section-title">เลือกจุดประจำการ</h2>
          <select className="input" style={{ width: "100%" }} aria-label="จุดประจำการ" value={point} onChange={(e) => choose(e.target.value)}>
            {board.points.map((p) => <option key={p.id} value={p.id}>📣 {p.name}</option>)}
          </select>
          <div className="hr" />
          {board.points.map((p) => (
            <div key={p.id} style={{ marginBottom: 12 }}>
              <div className="point-heading"><span className="sub" style={{ margin: 0 }}>คำขอ{p.name}</span><span className="point-label">{req(p).length} คิว</span></div>
              <p className="helper" style={{ margin: "2px 0 0" }}>สาขา {p.branches.join(", ") || "—"}</p>
            </div>
          ))}
          <div className="hr" />
          <p className="helper">แอดมินเพิ่ม/ลดจุด และกำหนดสาขาของแต่ละจุดได้ในหน้าตั้งค่า</p>
        </aside>
        <section>
          <div className="card pad">
            <div className="pane-header">
              <div><h2 className="section-title" style={{ margin: 0 }}>📣 {current?.name ?? "จุดเรียกคิว"}</h2><p className="sub" style={{ margin: "4px 0 0" }}>สาขา {current?.branches.join(", ") || "—"}</p></div>
              <span className="badge requested">{pending.length} รอประกาศ</span>
            </div>
            <div className={pending.length ? "call-grid" : "list"}>
              {pending.length ? pending.map((t) => (
                <article key={t.id} className="call-card center bcard" style={bstyle(t.branch)}>
                  <div className="call-title bcode">{t.code}</div>
                  <div className="call-name">{t.name}</div>
                  <div className="call-branch">สาขา {t.branch} · โต๊ะ {deskNum(t.desk_key)}</div>
                  <div className="detail">{t.school ? `${t.school} · ` : ""}ขอเมื่อ {tstamp(t.requested_at)}</div>
                  <button className="btn green big" onClick={() => void act("announce", { id: t.id })}>📢 เรียกคิวแล้ว · ยืนยัน</button>
                </article>
              )) : <Blank emoji="🔔"><b>ยังไม่มีคำขอเรียกคิวที่{current?.name ?? "จุดนี้"}</b><br />เมื่อรุ่นพี่กด “ขอเรียกคิวถัดไป” รายการจะปรากฏที่นี่</Blank>}
            </div>
          </div>
          <div className="card pad" style={{ marginTop: 15 }}>
            <div className="pane-header">
              <div><h2 className="section-title" style={{ margin: 0 }}>น้องๆ ที่รอคิวอยู่</h2><p className="sub" style={{ margin: "4px 0 0" }}>รุ่นพี่ยังไม่กดขอคิวถัดไป เรียงตามลำดับรับคิวของแต่ละสาขา</p></div>
              <span className="badge waiting">{waitingTotal} คน</span>
            </div>
            {waitingBy.length ? waitingBy.map(({ b, list }) => (
              <div key={b.id} className="wait-branch" style={bstyle(b.id)}>
                <div className="wait-head"><i className="bdot" /><b>{b.id}</b><span className="helper">{branchName(b.id)} · รอ {list.length} คน</span></div>
                <div className="wait-grid">
                  {list.slice(0, 12).map((t, i) => (
                    <div key={t.id} className="wait-card bcard">
                      <div className="wait-pos">ลำดับ {i + 1}</div>
                      <div className="wait-code bcode">{t.code}</div>
                      <div className="wait-name">{t.name}</div>
                      <div className="wait-meta">{t.school ? `${t.school} · ` : ""}รอ {waitMin(t.queued_at)} นาที</div>
                    </div>
                  ))}
                </div>
                {list.length > 12 && <p className="helper" style={{ margin: "8px 0 0" }}>และอีก {list.length - 12} คน</p>}
              </div>
            )) : <p className="empty-small">ไม่มีน้องรอคิว</p>}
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
                    <button className="btn danger small" onClick={() => void voidTicket(t)}>ยกเลิกคิว</button>
                  </div>
                </div>
              ))}</div>
            ) : <p className="empty-small">ยังไม่มีคิวที่เรียกแล้ว</p>}
          </div>
          <div className="card pad" style={{ marginTop: 15 }}>
            <h2 className="section-title">คิวที่ผ่านไปแล้ว</h2>
            <p className="sub">คิวที่ปรึกษาเสร็จแล้วของ{current?.name ?? "จุดนี้"} ภายใน 1 ชั่วโมงล่าสุด ไว้เช็คว่าคิวไหนจบไปแล้ว</p>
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
