"use client";
import { useEffect, useState } from "react";
import { BRANCHES, STATUS_TEXT, branchOf, type BoardTicket } from "@/lib/queue";
import { confirmDialog } from "@/lib/toast";
import { notify } from "@/lib/toast";
import { deviceId, hhmm, useBoard } from "./useBoard";


function useElapsed(since: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!since) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [since]);
  if (!since) return "00:00";
  const s = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** หน้ารุ่นพี่ประจำโต๊ะ: เลือกโต๊ะ → ขอคิวถัดไป → น้องมาถึง → จบคิว (คิวที่ไม่มารับ ข้ามแล้วคืนเข้าคิวได้) */
export default function DeskView() {
  const { board, offline, act, reload } = useBoard(3000);
  // โต๊ะของเครื่องนี้ = โต๊ะที่เครื่องนี้จองไว้ (ถาวร จนกว่าแอดมินจะปล่อย)
  const desk = board?.desks.find((x) => x.mine)?.key ?? "";
  const mine = board?.tickets.find((t) => t.desk_key === desk && ["requested", "called", "serving"].includes(t.status)) ?? null;
  const elapsed = useElapsed(mine?.status === "serving" ? mine.started_at : null);

  async function pick(k: string) {
    const ok = await confirmDialog("ยืนยันเลือกโต๊ะนี้?", "เมื่อเลือกแล้วเครื่องนี้จะถือโต๊ะนี้ไว้ตลอด เปลี่ยนเองไม่ได้ ต้องให้แอดมินปล่อยโต๊ะก่อน", { highlight: k.replace("-", " · โต๊ะ "), okLabel: "เลือกโต๊ะนี้" });
    if (!ok) return;
    const r = await fetch("/api/queue/claim", { method: "POST", body: JSON.stringify({ desk: k, device: deviceId() }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); notify("error", "เลือกโต๊ะนี้ไม่ได้", j.error); }
    else notify("success", "เลือกโต๊ะแล้ว", "เครื่องนี้ถือโต๊ะนี้ไว้");
    await reload();
  }

  if (!board) return <div className="card p-6 text-center text-muted">กำลังโหลด...</div>;
  const d = board.desks.find((x) => x.key === desk);
  const b = d ? branchOf(d.branch) : null;
  const waiting = d ? board.tickets.filter((t) => t.branch === d.branch && t.status === "waiting") : [];
  const skipped = d ? board.tickets.filter((t) => t.branch === d.branch && t.status === "skipped") : [];
  const inUse = d ? board.tickets.filter((t) => t.branch === d.branch && t.desk_key && ["requested", "called", "serving"].includes(t.status)).length : 0;
  const total = d ? board.desks.filter((x) => x.branch === d.branch && x.enabled).length : 0;

  async function skip(t: BoardTicket) {
    if (await confirmDialog("ข้ามคิวนี้?", "น้องยังไม่มาที่โต๊ะ ระบบจะเก็บไว้ในรายการข้ามคิว และคืนเข้าคิวได้ภายหลัง", { highlight: `${t.code} · ${t.name}`, okLabel: "ข้ามคิว", danger: true })) await act("skip", { id: t.id });
  }

  return (
    <div className="space-y-4">
      {offline && <p className="rounded-xl bg-amber-50 px-4 py-2 text-[0.8125rem] font-semibold text-amber-700">เชื่อมต่อไม่ได้ชั่วคราว กำลังลองใหม่...</p>}
      <section className="card p-4">
        {desk ? (
          <p className="text-[0.8125rem] text-muted">🔒 เครื่องนี้ถือโต๊ะนี้ไว้ ถ้าต้องการเปลี่ยนโต๊ะ ให้แจ้งแอดมินปล่อยโต๊ะ</p>
        ) : (<>
        <label className="lbl">เลือกโต๊ะที่รับผิดชอบ</label>
        <select className="field" value={desk} onChange={(e) => void pick(e.target.value)}>
          <option value="" disabled>เลือกโต๊ะ</option>
          {BRANCHES.map((br) => (
            <optgroup key={br.id} label={`${br.id} — ${br.name}`}>
              {board.desks.filter((x) => x.branch === br.id).map((x) => <option key={x.key} value={x.key} disabled={!x.enabled || x.taken}>{x.branch} · โต๊ะ {x.num}{!x.enabled ? " (ปิด)" : x.taken ? " (มีเครื่องอื่นถืออยู่)" : ""}</option>)}
            </optgroup>
          ))}
        </select>
        </>)}
      </section>

      {d && b && (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3" style={{ background: b.soft }}>
            <div>
              <div className="text-[1.25rem] font-extrabold" style={{ color: b.ink }}>{d.branch} · โต๊ะ {d.num}</div>
              <div className="text-[0.8125rem] text-muted">{b.name} · จุดเรียกคิว {d.point}</div>
            </div>
            <div className="text-right text-[0.8125rem] text-muted">รอคิว<div className="text-[1.75rem] font-extrabold leading-none" style={{ color: b.ink }}>{waiting.length}</div></div>
          </div>
          <div className="space-y-3 p-4">
            {mine ? (
              <div className="rounded-2xl border border-line p-4 text-center">
                <div className="text-[0.8125rem] font-bold text-brand">{STATUS_TEXT[mine.status]}</div>
                <div className="my-1 text-[2.75rem] font-extrabold leading-none tracking-tight" style={{ color: b.ink }}>{mine.code}</div>
                <div className="text-[1.0625rem] font-bold">{mine.name}</div>
                <div className="text-[0.8125rem] text-muted">{[mine.school, mine.grade].filter(Boolean).join(" · ") || "—"}</div>
                <div className="mt-4 space-y-2">
                  {mine.status === "requested" && (
                    <>
                      <p className="text-[0.875rem] text-muted">ส่งไปจุดเรียกคิว {mine.point} แล้ว รอเจ้าหน้าที่ประกาศเรียก</p>
                      <button className="btn btn-ghost w-full" onClick={() => act("unassign", { id: mine.id })}>↩ คืนคิวเข้ารายการรอ</button>
                    </>
                  )}
                  {mine.status === "called" && (
                    <>
                      <p className="text-[0.875rem] text-muted">เรียกแล้ว รอน้องเดินมาที่โต๊ะ</p>
                      <button className="btn w-full" onClick={() => act("start", { id: mine.id })}>✓ น้องมาถึง · เริ่มปรึกษา</button>
                      <button className="btn btn-ghost w-full !text-red-600" onClick={() => skip(mine)}>ไม่มารับคิว · ข้าม</button>
                    </>
                  )}
                  {mine.status === "serving" && (
                    <>
                      <div className="rounded-xl bg-slate-50 py-2"><span className="text-[1.5rem] font-extrabold tabular-nums">{elapsed}</span> <span className="text-[0.8125rem] text-muted">เวลาปรึกษา (เป้าหมาย ~10 นาที)</span></div>
                      <button className="btn w-full" onClick={() => act("finish", { id: mine.id })}>✓ ปรึกษาเสร็จสิ้น · ปิดคิว</button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line p-5 text-center">
                <div className="text-[1.125rem] font-extrabold">ว่าง · พร้อมรับคิว</div>
                <p className="mb-3 mt-1 text-[0.8125rem] text-muted">
                  {waiting.length ? <>คิวถัดไป <b>{waiting[0].code}</b> · {inUse}/{total} โต๊ะกำลังใช้งาน</> : "ยังไม่มีน้องรอในสาขานี้"}
                </p>
                <button className="btn w-full" disabled={!d.enabled || !waiting.length} onClick={() => act("next", { desk })}>📣 ขอเรียกคิวถัดไป</button>
              </div>
            )}
          </div>
        </section>
      )}

      {d && skipped.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-1 text-[1rem] font-extrabold">คิวที่ถูกข้าม ({skipped.length})</h2>
          <p className="mb-2 text-[0.8125rem] text-muted">ถ้าน้องกลับมา กด “คืนเข้าคิว” จะไปต่อท้ายแถว</p>
          <ul className="divide-y divide-line">
            {skipped.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0"><b>{t.code}</b> <span className="text-[0.8125rem] text-muted">{t.name} · {hhmm(t.finished_at)}</span></div>
                <button className="btn btn-ghost !h-9 shrink-0 !px-3 !text-[0.8125rem]" onClick={() => act("requeue", { id: t.id })}>คืนเข้าคิว</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
