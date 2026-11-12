"use client";
import { useState } from "react";
import type { Board, CallPoint } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";
import QueueQrCards from "./QueueQrCards";
import { Badge, BRANCHES, Hero, IN_DESK } from "./ui";

/** หน้าตั้งค่าระบบ (setupUI ของต้นแบบ) ต่อกับ PATCH /api/queue/desks */
export default function SetupView({ board, reload }: { board: Board; reload: () => Promise<void> }) {
  const [draft, setDraft] = useState<CallPoint[]>(() => board.points.map((p) => ({ ...p, branches: [...p.branches] })));
  const [saved, setSaved] = useState(() => JSON.stringify(board.points));
  const dirty = JSON.stringify(draft) !== saved;
  const assigned = new Set(draft.flatMap((p) => p.branches));
  const unassigned = BRANCHES.filter((b) => !assigned.has(b.id));

  const rename = (id: string, name: string) => setDraft((d) => d.map((p) => (p.id === id ? { ...p, name } : p)));
  // สาขาหนึ่งอยู่ได้จุดเดียว: ติ๊กที่จุดนี้ = ย้ายออกจากจุดอื่น
  const toggle = (id: string, b: string) => setDraft((d) => d.map((p) => {
    const has = p.branches.includes(b);
    if (p.id === id) return { ...p, branches: has ? p.branches.filter((x) => x !== b) : [...p.branches, b] };
    return { ...p, branches: p.branches.filter((x) => x !== b) };
  }));
  function addPoint() {
    const used = new Set(draft.map((p) => p.id));
    const id = "ABCDEFGH".split("").find((c) => !used.has(c));
    if (!id) { notify("error", "เพิ่มไม่ได้", "มีจุดเรียกคิวได้สูงสุด 8 จุด"); return; }
    setDraft((d) => [...d, { id, name: `จุด ${id}`, branches: [] }]);
  }
  async function removePoint(p: CallPoint) {
    if (draft.length <= 1) { notify("error", "ลบไม่ได้", "ต้องมีจุดเรียกคิวอย่างน้อย 1 จุด"); return; }
    if (!(await confirmDialog("ลบจุดเรียกคิวนี้?", p.branches.length ? `สาขา ${p.branches.join(", ")} จะย้ายไปอยู่จุดแรกโดยอัตโนมัติ` : undefined, { highlight: p.name, okLabel: "ลบจุด", danger: true }))) return;
    setDraft((d) => {
      const rest = d.filter((x) => x.id !== p.id);
      rest[0] = { ...rest[0], branches: [...rest[0].branches, ...p.branches] };
      return rest;
    });
  }
  async function savePoints() {
    const body = draft.map((p) => ({ ...p, name: p.name.trim() || `จุด ${p.id}` }));
    const r = await fetch("/api/queue/desks", { method: "PATCH", body: JSON.stringify({ points: body }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { notify("error", "บันทึกจุดเรียกคิวไม่สำเร็จ", j.error); return; }
    setDraft(body); setSaved(JSON.stringify(body)); notify("success", "บันทึกจุดเรียกคิวแล้ว");
    await reload();
  }

  async function patch(body: object, okText: string) {
    const r = await fetch("/api/queue/desks", { method: "PATCH", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) notify("error", "บันทึกไม่สำเร็จ", j.error); else notify("success", okText);
    await reload();
  }
  async function release(key: string) {
    if (await confirmDialog("ปล่อยโต๊ะนี้?", "เครื่องที่ถือโต๊ะอยู่จะเลือกโต๊ะใหม่ได้", { highlight: key.replace("-", " · โต๊ะ "), okLabel: "ปล่อยโต๊ะ", danger: true })) await patch({ key, release: true }, `ปล่อยโต๊ะ ${key} แล้ว`);
  }
  const requested = board.tickets.filter((t) => t.status === "requested").length;
  const serving = board.tickets.filter((t) => t.status === "serving").length;
  const own = (key: string) => board.tickets.find((t) => t.desk_key === key && IN_DESK.includes(t.status));

  return (
    <>
      <Hero kicker="EVENT ADMIN" title="ตั้งค่าจำนวนโต๊ะและจุดเรียกคิว" desc="เพิ่ม/ลดจุดเรียกคิวได้ และกำหนดว่าแต่ละจุดดูแลคำขอจากสาขา (รุ่นพี่) ไหนบ้าง" />
      <div className="kpi-grid">
        <div className="kpi"><small>โต๊ะทั้งหมด</small><div className="value">{board.desks.length}</div></div>
        <div className="kpi"><small>รอเจ้าหน้าที่ประกาศ</small><div className="value">{requested}</div></div>
        <div className="kpi"><small>กำลังปรึกษา</small><div className="value">{serving}</div></div>
      </div>
      <section className="card pad" style={{ marginBottom: 15 }}>
        <div className="pane-header">
          <div><h2 className="section-title">เปิด/ปิดรับปรึกษารายสาขา</h2><p className="sub" style={{ margin: 0 }}>สาขาที่ปิดจะไม่ขึ้นให้น้องเลือกรับคิว (ทั้งตอนสแกน QR และตอนเจ้าหน้าที่ออกคิวให้) · คิวที่รออยู่แล้วยังได้รับบริการตามปกติ</p></div>
        </div>
        <div className="point-branches">
          {BRANCHES.map((b) => {
            const isOpen = !board.closed.includes(b.id);
            return (
              <label key={b.id} className={`point-chip ${isOpen ? "on" : ""}`} style={{ "--bc": b.color, "--bi": b.ink } as React.CSSProperties}>
                <input type="checkbox" checked={isOpen} onChange={(e) => void patch({ branch: b.id, open: e.target.checked }, `${b.id} ${e.target.checked ? "เปิดรับปรึกษาแล้ว" : "ปิดรับปรึกษาแล้ว"}`)} />
                <i className="bdot" /><b>{b.id}</b><span>{b.name}</span>
                <b style={{ marginLeft: "auto", color: isOpen ? "#13784d" : "#b91c1c" }}>{isOpen ? "เปิดรับ" : "ปิดรับ"}</b>
              </label>
            );
          })}
        </div>
      </section>
      <section className="card pad" style={{ marginBottom: 15 }}>
        <div className="pane-header">
          <div><h2 className="section-title">จุดเรียกคิว ({draft.length} จุด)</h2><p className="sub" style={{ margin: 0 }}>เจ้าหน้าที่แต่ละจุดจะเห็นคำขอเรียกคิวจากสาขาที่ติ๊กไว้ · สาขาหนึ่งอยู่ได้จุดเดียว · เห็นผลกับหน้า “เจ้าหน้าที่เรียกคิว” ทันทีหลังบันทึก</p></div>
          <div className="button-row">
            <button className="btn outline small" onClick={addPoint}>+ เพิ่มจุดเรียกคิว</button>
            <button className="btn primary small" onClick={() => void savePoints()} disabled={!dirty || unassigned.length > 0}>บันทึกจุดเรียกคิว</button>
          </div>
        </div>
        {unassigned.length > 0 && <div className="tip" style={{ marginBottom: 12 }}>⚠ สาขา <b>{unassigned.map((b) => b.id).join(", ")}</b> ยังไม่อยู่ในจุดใด ต้องติ๊กให้ครบทุกสาขาก่อนบันทึก</div>}
        <div className="point-grid">
          {draft.map((p) => (
            <div key={p.id} className="point-card">
              <div className="row between" style={{ gap: 8, marginBottom: 10 }}>
                <input className="input" style={{ flex: 1, minWidth: 0 }} value={p.name} maxLength={30} aria-label="ชื่อจุดเรียกคิว" onChange={(e) => rename(p.id, e.target.value)} />
                <button className="btn danger small" onClick={() => void removePoint(p)} disabled={draft.length <= 1} aria-label={`ลบ ${p.name}`}>ลบ</button>
              </div>
              <div className="point-branches">
                {BRANCHES.map((b) => {
                  const on = p.branches.includes(b.id);
                  return (
                    <label key={b.id} className={`point-chip ${on ? "on" : ""}`} style={{ "--bc": b.color, "--bi": b.ink } as React.CSSProperties}>
                      <input type="checkbox" checked={on} onChange={() => toggle(p.id, b.id)} />
                      <i className="bdot" /><b>{b.id}</b><span>{b.name}</span>
                    </label>
                  );
                })}
              </div>
              <p className="helper" style={{ margin: "8px 0 0" }}>ดูแล {p.branches.length} สาขา · {board.desks.filter((d) => p.branches.includes(d.branch)).length} โต๊ะ</p>
            </div>
          ))}
        </div>
      </section>
      <section className="card pad">
        <div className="pane-header">
          <div><h2 className="section-title">ผังโต๊ะและเส้นทางเรียกคิว</h2><p className="sub" style={{ margin: 0 }}>เปิด/ปิดการให้บริการของแต่ละโต๊ะ (จุดเรียกคิวของโต๊ะขึ้นกับสาขา ตั้งได้ด้านบน)</p></div>
          <div className="button-row">
            <a className="btn outline small" href="/api/queue/export">↓ CSV คิวทั้งหมด</a>
          </div>
        </div>
        <div className="row between" style={{ marginBottom: 12 }}>
          <div><b>ระบบรับคิว: {board.open ? "เปิดอยู่" : "ปิดอยู่"}</b> <span className="helper">· วันที่ {board.day} · เลขคิวเริ่มใหม่ทุกวัน</span></div>
          <button className={`btn small ${board.open ? "danger" : "primary"}`} onClick={() => void patch({ queueOpen: !board.open }, board.open ? "ปิดรับคิวแล้ว" : "เปิดรับคิวแล้ว")}>{board.open ? "ปิดรับคิว" : "เปิดรับคิว"}</button>
        </div>
        <div className="tip" style={{ marginBottom: 12 }}><b>จุดเรียกคิว</b> · กำหนดตามสาขาในกรอบด้านบน · รุ่นพี่แต่ละเครื่องจะถือโต๊ะของตัวเองถาวร ถ้าต้องการให้เปลี่ยนโต๊ะ ให้กด “ปล่อยโต๊ะ”</div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>สาขา</th><th>โต๊ะ</th><th>จุดเรียกคิว</th><th>เปิดโต๊ะ</th><th>สถานะปัจจุบัน</th><th>เครื่องที่ถือโต๊ะ</th></tr></thead>
            <tbody>
              {BRANCHES.map((b) => board.desks.filter((d) => d.branch === b.id).map((d) => {
                const t = own(d.key);
                return (
                  <tr key={d.key}>
                    <td>{d.branch}</td><td>โต๊ะ {d.num}</td>
                    <td>
                      <span className="badge">{board.points.find((x) => x.id === d.point)?.name ?? d.point}</span>
                    </td>
                    <td><label className="check"><input type="checkbox" checked={d.enabled} disabled={!!t} onChange={(e) => void patch({ key: d.key, enabled: e.target.checked }, `โต๊ะ ${d.key} ${e.target.checked ? "เปิด" : "ปิด"} แล้ว`)} /><span>{d.enabled ? "เปิด" : "ปิด"}</span></label></td>
                    <td>{t ? <Badge status={t.status} /> : <span className="badge">ว่าง</span>}</td>
                    <td>{d.taken || d.mine ? <button className="btn danger small" onClick={() => void release(d.key)}>ปล่อยโต๊ะ</button> : <span className="helper">ว่าง</span>}</td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </section>
      <QueueQrCards />
    </>
  );
}
