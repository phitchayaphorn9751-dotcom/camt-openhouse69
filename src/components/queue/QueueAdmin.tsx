"use client";
import Link from "next/link";
import { BRANCHES, STATUS_TEXT, type BoardDesk } from "@/lib/queue";
import { notify } from "@/lib/toast";
import { useBoard } from "./useBoard";

/** แอดมินคิว: ภาพรวมรายสาขา · ตั้งค่าโต๊ะ/จุดเรียกคิว · เปิด-ปิดระบบคิว · ส่งออก CSV */
export default function QueueAdmin() {
  const { board, reload } = useBoard(4000);

  async function patch(body: object, okText: string) {
    const r = await fetch("/api/queue/desks", { method: "PATCH", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) notify("error", "บันทึกไม่สำเร็จ", j.error);
    else notify("success", okText);
    await reload();
  }

  if (!board) return <div className="card p-6 text-center text-muted">กำลังโหลด...</div>;
  const by = (b: string, s: string) => board.tickets.filter((t) => t.branch === b && t.status === s).length;
  const busy = (d: BoardDesk) => board.tickets.find((t) => t.desk_key === d.key && ["requested", "called", "serving"].includes(t.status));

  return (
    <div className="space-y-4">
      <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <div className="text-[1rem] font-extrabold">ระบบรับคิว {board.open ? "เปิดอยู่" : "ปิดอยู่"}</div>
          <div className="text-[0.8125rem] text-muted">วันที่ {board.day} · เลขคิวเริ่มใหม่ทุกวัน</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/queue/call" className="btn btn-ghost !h-10 !px-4 !text-[0.875rem]">จุดเรียกคิว</Link>
          <Link href="/queue/desk" className="btn btn-ghost !h-10 !px-4 !text-[0.875rem]">โต๊ะปรึกษา</Link>
          <a href="/api/queue/export" className="btn btn-ghost !h-10 !px-4 !text-[0.875rem]">↓ CSV คิวทั้งหมด</a>
          <button className="btn !h-10 !px-4 !text-[0.875rem]" onClick={() => patch({ queueOpen: !board.open }, board.open ? "ปิดรับคิวแล้ว" : "เปิดรับคิวแล้ว")}>{board.open ? "ปิดรับคิว" : "เปิดรับคิว"}</button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {BRANCHES.map((b) => (
          <div key={b.id} className="card p-3" style={{ borderTop: `5px solid ${b.color}` }}>
            <div className="font-extrabold" style={{ color: b.ink }}>{b.id}</div>
            <div className="text-[1.75rem] font-extrabold leading-tight">{board.waiting[b.id]} <span className="text-[0.8125rem] font-semibold text-muted">รอ</span></div>
            <div className="text-[0.8125rem] text-muted">กำลังปรึกษา {by(b.id, "serving")} · เสร็จ {board.doneCount[b.id]} · ข้าม {by(b.id, "skipped")}</div>
          </div>
        ))}
      </section>

      <section className="card p-4">
        <h2 className="text-[1.0625rem] font-extrabold">ผังโต๊ะและจุดเรียกคิว</h2>
        <p className="mb-3 text-[0.8125rem] text-muted">เลือกว่าแต่ละโต๊ะส่งคำขอไปจุด A หรือ B และเปิด/ปิดโต๊ะ</p>
        <div className="overflow-x-auto">
          <table className="w-full text-[0.875rem]">
            <thead><tr className="text-left text-muted"><th className="py-2">โต๊ะ</th><th>จุดเรียกคิว</th><th>เปิดโต๊ะ</th><th>สถานะ</th><th>เครื่องที่ถือโต๊ะ</th></tr></thead>
            <tbody>
              {board.desks.map((d) => {
                const t = busy(d);
                return (
                  <tr key={d.key} className="border-t border-line">
                    <td className="py-2 font-bold">{d.branch} · โต๊ะ {d.num}</td>
                    <td>
                      <select className="field !h-9 !w-24 !py-0" value={d.point} onChange={(e) => patch({ key: d.key, point: e.target.value }, `ย้าย ${d.key} ไปจุด ${e.target.value}`)}>
                        <option value="A">จุด A</option><option value="B">จุด B</option>
                      </select>
                    </td>
                    <td><input type="checkbox" className="h-5 w-5 accent-[#f15a24]" checked={d.enabled} onChange={(e) => patch({ key: d.key, enabled: e.target.checked }, e.target.checked ? `เปิด ${d.key}` : `ปิด ${d.key}`)} /></td>
                    <td>{t ? <span className="font-semibold text-brand">{t.code} · {STATUS_TEXT[t.status]}</span> : <span className="text-muted">ว่าง</span>}</td>
                    <td>{d.taken || d.mine ? <button className="text-[0.8125rem] font-semibold text-red-600 underline" onClick={() => patch({ key: d.key, release: true }, `ปล่อยโต๊ะ ${d.key} แล้ว`)}>ปล่อยโต๊ะ</button> : <span className="text-muted">ว่าง</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
