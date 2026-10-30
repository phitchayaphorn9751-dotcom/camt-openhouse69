"use client";
import type { Board } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";
import QueueQrCards from "./QueueQrCards";
import { Badge, BRANCHES, Hero, IN_DESK } from "./ui";

/** หน้าตั้งค่าระบบ (setupUI ของต้นแบบ) ต่อกับ PATCH /api/queue/desks */
export default function SetupView({ board, reload }: { board: Board; reload: () => Promise<void> }) {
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
      <Hero kicker="EVENT ADMIN" title="ตั้งค่าจำนวนโต๊ะและจุดเรียกคิว" desc="ค่าเริ่มต้นเป็น 12 โต๊ะ รวม 5 สาขา และมีเจ้าหน้าที่เรียกคิว 2 จุด แต่ละโต๊ะเลือกได้ว่าจะส่งคำขอไปจุดไหน" />
      <div className="kpi-grid">
        <div className="kpi"><small>โต๊ะทั้งหมด</small><div className="value">{board.desks.length}</div></div>
        <div className="kpi"><small>รอเจ้าหน้าที่ประกาศ</small><div className="value">{requested}</div></div>
        <div className="kpi"><small>กำลังปรึกษา</small><div className="value">{serving}</div></div>
      </div>
      <section className="card pad">
        <div className="pane-header">
          <div><h2 className="section-title">ผังโต๊ะและเส้นทางเรียกคิว</h2><p className="sub" style={{ margin: 0 }}>กำหนดจุดเรียกคิว A/B สำหรับแต่ละโต๊ะ รวมทั้งเปิด/ปิดการให้บริการ</p></div>
          <div className="button-row">
            <a className="btn outline small" href="/api/queue/export">↓ CSV คิวทั้งหมด</a>
          </div>
        </div>
        <div className="row between" style={{ marginBottom: 12 }}>
          <div><b>ระบบรับคิว: {board.open ? "เปิดอยู่" : "ปิดอยู่"}</b> <span className="helper">· วันที่ {board.day} · เลขคิวเริ่มใหม่ทุกวัน</span></div>
          <button className={`btn small ${board.open ? "danger" : "primary"}`} onClick={() => void patch({ queueOpen: !board.open }, board.open ? "ปิดรับคิวแล้ว" : "เปิดรับคิวแล้ว")}>{board.open ? "ปิดรับคิว" : "เปิดรับคิว"}</button>
        </div>
        <div className="tip" style={{ marginBottom: 12 }}><b>การจับคู่จุด A/B</b> · ปรับให้ตรงตำแหน่งหน้างานจริงได้ · รุ่นพี่แต่ละเครื่องจะถือโต๊ะของตัวเองถาวร ถ้าต้องการให้เปลี่ยนโต๊ะ ให้กด “ปล่อยโต๊ะ”</div>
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
                      <select aria-label={`จุดเรียกคิว ${d.key}`} value={d.point} onChange={(e) => void patch({ key: d.key, point: e.target.value }, `เปลี่ยนจุดเรียกคิวของ ${d.key} เป็น ${e.target.value}`)}>
                        <option value="A">จุด A</option><option value="B">จุด B</option>
                      </select>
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
