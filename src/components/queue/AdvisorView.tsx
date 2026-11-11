"use client";
import { useState } from "react";
import type { Board, BoardTicket } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";
import { Badge, BRANCHES, Blank, Hero, IN_DESK, LiveElapsed, branchName, tstamp } from "./ui";
import { deviceId } from "./useBoard";

type Act = (action: string, extra?: { id?: string; desk?: string }) => Promise<boolean>;

/** หน้ารุ่นพี่ประจำโต๊ะ (advisorUI ของต้นแบบ) */
export default function AdvisorView({ board, isAdmin, act, reload }: { board: Board; isAdmin: boolean; act: Act; reload: () => Promise<void> }) {
  const [adminPick, setAdminPick] = useState("");
  const mineKey = isAdmin ? "" : board.desks.find((x) => x.mine)?.key ?? "";
  const key = isAdmin ? (adminPick || board.desks.find((x) => x.enabled)?.key || "") : mineKey;
  const d = board.desks.find((x) => x.key === key) ?? null;
  const ptName = (id: string | null) => board.points.find((x) => x.id === id)?.name ?? (id ? `จุด ${id}` : "—");

  async function pick(k: string) {
    if (isAdmin) { setAdminPick(k); return; }
    const ok = await confirmDialog("ยืนยันเลือกโต๊ะนี้?", "เมื่อเลือกแล้วเครื่องนี้จะถือโต๊ะนี้ไว้ตลอด เปลี่ยนเองไม่ได้ ต้องให้แอดมินปล่อยโต๊ะก่อน", { highlight: k.replace("-", " · โต๊ะ "), okLabel: "เลือกโต๊ะนี้" });
    if (!ok) return;
    const r = await fetch("/api/queue/claim", { method: "POST", body: JSON.stringify({ desk: k, device: deviceId() }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); notify("error", "เลือกโต๊ะนี้ไม่ได้", j.error); }
    else notify("success", "เลือกโต๊ะแล้ว", "เครื่องนี้ถือโต๊ะนี้ไว้");
    await reload();
  }

  async function skip(t: BoardTicket) {
    if (await confirmDialog("ข้ามคิวนี้?", "น้องยังไม่มาที่โต๊ะ ระบบจะเก็บไว้ในรายการข้ามคิว และคืนเข้าคิวได้ภายหลัง", { highlight: `${t.code} · ${t.name}`, okLabel: "ข้ามคิว", danger: true })) await act("skip", { id: t.id });
  }

  const active = d ? board.tickets.find((t) => t.desk_key === d.key && IN_DESK.includes(t.status)) ?? null : null;
  const waitingTotal = d ? board.waiting[d.branch] ?? 0 : 0;
  const skipped = d ? board.tickets.filter((t) => t.branch === d.branch && t.status === "skipped") : [];

  return (
    <>
      <Hero kicker="FOR ADVISORS" title="หน้ารุ่นพี่ประจำโต๊ะ" desc="เลือกว่าอยู่สาขาไหนและโต๊ะหมายเลขอะไร จากนั้นกดขอคิวถัดไป ระบบส่งคำขอไปยังเจ้าหน้าที่เรียกคิวหน้าห้องโดยอัตโนมัติ" />
      <div className="layout">
        <aside className="card pad">
          <h2 className="section-title">โต๊ะที่รับผิดชอบ</h2>
          <div className="field">
            <label htmlFor="desk-pick">เลือกโต๊ะ</label>
            <select className="input" id="desk-pick" value={key} disabled={!isAdmin && !!mineKey} onChange={(e) => void pick(e.target.value)}>
              {!key && <option value="" disabled>เลือกโต๊ะ</option>}
              {BRANCHES.map((br) => (
                <optgroup key={br.id} label={`${br.id} — ${br.name}`}>
                  {board.desks.filter((x) => x.branch === br.id).map((x) => (
                    <option key={x.key} value={x.key} disabled={!x.enabled || (!isAdmin && x.taken)}>
                      {x.branch} · โต๊ะ {x.num}{!x.enabled ? " (ปิด)" : !isAdmin && x.taken ? " (มีเครื่องอื่นถืออยู่)" : ""}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          {!isAdmin && mineKey && <p className="helper" style={{ marginTop: 10 }}>🔒 เครื่องนี้ถือโต๊ะนี้ไว้ ถ้าต้องการเปลี่ยนให้แจ้งแอดมินปล่อยโต๊ะ</p>}
          {isAdmin && <p className="helper" style={{ marginTop: 10 }}>โหมดแอดมิน: เลือกโต๊ะใดก็ได้เพื่อสั่งงานแทน โดยไม่จองโต๊ะให้เครื่องนี้</p>}
          {d && (<>
            <div className="hr" />
            <div className="tip"><b>{ptName(d.point)}</b><br />เลขคิวที่โต๊ะนี้ขอจะไปปรากฏบนมือถือของเจ้าหน้าที่ประจำ{ptName(d.point)}<br /><span className="helper">แก้ไขการจับคู่จุดเรียกคิวได้ในหน้าตั้งค่า</span></div>
          </>)}
        </aside>

        <div>
          {!d ? (
            <section className="card pad"><Blank emoji="🪑"><b>ยังไม่ได้เลือกโต๊ะ</b><br />เลือกโต๊ะที่รับผิดชอบทางด้านซ้ายก่อน แล้วจึงขอคิวถัดไปได้</Blank></section>
          ) : (
            <section className="card pad">
              <div className="pane-header center-head">
                <div><h2 className="section-title" style={{ marginBottom: 5 }}>{d.branch} · โต๊ะ {d.num}</h2><p className="sub" style={{ margin: 0 }}>{branchName(d.branch)}</p></div>
                {!d.enabled && <span className="badge skipped">ปิดโต๊ะ</span>}
              </div>
              <div className="kpi-grid center">
                <div className="kpi"><small>รอคิวสาขานี้</small><div className="value">{waitingTotal}</div></div>
                <div className="kpi"><small>ผ่านไปแล้ว</small><div className="value">{board.doneCount[d.branch] ?? 0} <span style={{ fontSize: 13, fontWeight: 800 }}>คิว</span></div></div>
                <div className="kpi"><small>จุดเรียกคิว</small><div className="value" style={{ fontSize: 22 }}>{ptName(d.point)}</div></div>
              </div>
              {active ? (
                <div className="slot-summary center">
                  <div className="row" style={{ gap: 8, alignItems: "center" }}><small className="highlight">คิวของโต๊ะนี้</small><Badge status={active.status} /></div>
                  <div className="code">{active.code}</div>
                  <p style={{ marginBottom: 4 }}><b>{active.name}</b>{active.school ? ` · ${active.school}` : ""}{active.grade ? ` · ${active.grade}` : ""}</p>
                  <p>{active.status === "requested" ? `ส่งคำขอไป${ptName(active.point)}แล้ว รอเจ้าหน้าที่กด “เรียกแล้ว”` : active.status === "called" ? "เจ้าหน้าที่เรียกแล้ว รอน้องเดินมาที่โต๊ะ" : `กำลังให้คำปรึกษาที่โต๊ะ ${d.num}`}</p>
                  {active.status === "requested" ? (
                    <button className="btn outline" onClick={() => void act("unassign", { id: active.id })}>↩ คืนคิวเข้ารายการรอ</button>
                  ) : active.status === "called" ? (
                    <div className="stack">
                      <button className="btn green big" onClick={() => void act("start", { id: active.id })}>✓ น้องมาถึง · เริ่มปรึกษา</button>
                      <button className="btn danger" onClick={() => void skip(active)}>ไม่มารับคิว · ข้าม</button>
                    </div>
                  ) : (<>
                    <LiveElapsed since={active.started_at} />
                    <button className="btn green big" onClick={() => void act("finish", { id: active.id })}>✓ ปรึกษาเสร็จสิ้น · ปิดคิว</button>
                  </>)}
                </div>
              ) : (
                <div className="slot-summary center">
                  <small>สถานะโต๊ะ</small>
                  <div className="code free-text">ว่าง</div>
                  <p>เมื่อกดขอคิว ระบบจะจัดเลขคิวที่รอนานที่สุดของสาขานี้ให้โต๊ะโดยเฉพาะ</p>
                  <button className="btn primary big" disabled={!d.enabled || !waitingTotal} onClick={() => void act("next", { desk: d.key })}>📣 ขอเรียกคิวถัดไป</button>
                </div>
              )}
              <div className="tip flow-steps">{["ผู้เข้าร่วมรับคิว", "รุ่นพี่เรียกคิว", "ผู้เรียกคิวประกาศ", "รุ่นพี่ให้คำปรึกษา", "จบคิว"].map((x, i) => <span key={x}>{i + 1}. {x}</span>)}</div>
            </section>
          )}

          {d && (
            <section className="card pad" style={{ marginTop: 15 }}>
              <h2 className="section-title">คิวที่ถูกข้าม · {d.branch}</h2>
              <p className="sub">น้องที่ยังไม่มารับคิว กดคืนเข้าคิวเพื่อไปต่อท้ายแถวของสาขา</p>
              {skipped.length ? (
                <div className="list">{skipped.map((t) => (
                  <div className="list-row" key={t.id}>
                    <div><b>{t.code}</b> <span className="helper">{t.name}{t.school ? ` · ${t.school}` : ""} · {tstamp(t.finished_at)}</span></div>
                    <button className="btn outline small" onClick={() => void act("requeue", { id: t.id })}>คืนเข้าคิว</button>
                  </div>
                ))}</div>
              ) : <p className="empty-small">ไม่มีคิวที่ถูกข้าม</p>}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
