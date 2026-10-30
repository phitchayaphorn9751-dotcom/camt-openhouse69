"use client";
import { useEffect, useRef, useState } from "react";
import { branchOf, type BoardTicket } from "@/lib/queue";
import { confirmDialog } from "@/lib/toast";
import { beep, hhmm, useBoard } from "./useBoard";

const KEY = "oh_point";
const deskNum = (k: string | null) => k?.match(/-(\d+)$/)?.[1] ?? "—";

/** หน้าเจ้าหน้าที่จุดเรียกคิว A/B: เห็นคำขอจากโต๊ะ → ประกาศเสียง → กดยืนยัน */
export default function CallView() {
  const { board, offline, act } = useBoard(2500);
  const [point, setPoint] = useState<"A" | "B">("A");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v === "A" || v === "B") setPoint(v); } catch { /* ไม่มี storage */ } }, []);

  const pending = board?.tickets.filter((t) => t.status === "requested" && t.point === point).sort((a, b) => (a.requested_at ?? "").localeCompare(b.requested_at ?? "")) ?? [];
  const called = board?.tickets.filter((t) => t.status === "called" && t.point === point).sort((a, b) => (b.called_at ?? "").localeCompare(a.called_at ?? "")) ?? [];
  const skipped = board?.tickets.filter((t) => t.status === "skipped") ?? [];
  const count = (p: string) => board?.tickets.filter((t) => t.status === "requested" && t.point === p).length ?? 0;

  // มีคำขอใหม่เข้ามา → เสียง + สั่นเตือน
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!board) return;
    if (seen.current !== null && pending.length > seen.current) beep();
    seen.current = pending.length;
  }, [board, pending.length]);

  function choose(p: "A" | "B") { setPoint(p); seen.current = null; try { localStorage.setItem(KEY, p); } catch { /* ไม่มี storage */ } }

  async function skip(t: BoardTicket) {
    if (await confirmDialog("ข้ามคิวนี้?", "ยังไม่มีน้องมาที่โต๊ะ ระบบจะเก็บไว้ในรายการข้ามคิว และคืนเข้าคิวได้ภายหลัง", { highlight: `${t.code} · ${t.name}`, okLabel: "ข้ามคิว", danger: true })) await act("skip", { id: t.id });
  }

  if (!board) return <div className="card p-6 text-center text-muted">กำลังโหลด...</div>;
  return (
    <div className="space-y-4">
      {offline && <p className="rounded-xl bg-amber-50 px-4 py-2 text-[0.8125rem] font-semibold text-amber-700">เชื่อมต่อไม่ได้ชั่วคราว กำลังลองใหม่...</p>}
      <section className="card p-4">
        <div className="mb-1 text-[0.8125rem] font-bold text-muted">เลือกจุดประจำการ</div>
        <div className="grid grid-cols-2 gap-2">
          {(["A", "B"] as const).map((p) => (
            <button key={p} onClick={() => choose(p)} className={`rounded-xl border px-3 py-3 text-left font-extrabold ${point === p ? "border-brand bg-orange-50 text-brand" : "border-line bg-white"}`}>
              📣 จุด {p}
              <span className="block text-[0.8125rem] font-semibold text-muted">{count(p)} รอประกาศ</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[1.0625rem] font-extrabold">รอประกาศ ({pending.length})</h2>
        {pending.length === 0 && <div className="card p-6 text-center text-muted">🔔 ยังไม่มีคำขอเรียกคิวที่จุด {point}<br /><span className="text-[0.8125rem]">เมื่อรุ่นพี่กด “ขอเรียกคิวถัดไป” จะแสดงที่นี่</span></div>}
        {pending.map((t, i) => {
          const b = branchOf(t.branch);
          return (
            <article key={t.id} className="card overflow-hidden" style={{ borderColor: i === 0 ? "#f7d6b2" : undefined }}>
              <div className="p-4">
                <div className="flex items-center justify-between text-[0.8125rem] font-bold"><span className="text-brand">คำขออันดับ {i + 1}</span><span className="text-muted">ขอเมื่อ {hhmm(t.requested_at)}</span></div>
                <div className="my-1 text-[2.5rem] font-extrabold leading-none tracking-tight" style={{ color: b?.ink }}>{t.code}</div>
                <div className="text-[0.9375rem] text-muted">{t.name} · สาขา <b>{t.branch}</b> · <b>โต๊ะ {deskNum(t.desk_key)}</b></div>
                <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[0.8125rem] leading-relaxed text-[#475569]">พูดว่า “ขอเชิญคิว {t.code} สาขา {t.branch} ที่โต๊ะ {deskNum(t.desk_key)} ค่ะ/ครับ”</p>
                <button className="btn mt-3 w-full" onClick={() => act("announce", { id: t.id })}>📢 เรียกด้วยเสียงแล้ว · ยืนยัน</button>
              </div>
            </article>
          );
        })}
      </section>

      <section className="card p-4">
        <h2 className="mb-1 text-[1rem] font-extrabold">เรียกไปแล้ว ({called.length})</h2>
        <p className="mb-2 text-[0.8125rem] text-muted">ถ้าน้องยังไม่มา เรียกซ้ำได้ หรือข้ามคิวไปก่อน</p>
        {called.length === 0 ? <p className="py-3 text-[0.875rem] text-muted">ยังไม่มีคิวที่เรียกแล้ว</p> : (
          <ul className="divide-y divide-line">
            {called.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0"><b>{t.code}</b> <span className="text-[0.8125rem] text-muted">โต๊ะ {deskNum(t.desk_key)} · {t.name} · {hhmm(t.called_at)}{t.repeat_count ? ` · เรียกซ้ำ ${t.repeat_count}` : ""}</span></div>
                <div className="flex gap-2">
                  <button className="btn btn-ghost !h-9 !px-3 !text-[0.8125rem]" onClick={() => act("repeat", { id: t.id })}>เรียกซ้ำ</button>
                  <button className="btn btn-ghost !h-9 !px-3 !text-[0.8125rem] !text-red-600" onClick={() => skip(t)}>ข้าม</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {skipped.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-1 text-[1rem] font-extrabold">คิวที่ถูกข้าม ({skipped.length})</h2>
          <p className="mb-2 text-[0.8125rem] text-muted">ถ้าน้องกลับมา กด “คืนเข้าคิว” จะไปต่อท้ายแถวของสาขา</p>
          <ul className="divide-y divide-line">
            {skipped.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0"><b>{t.code}</b> <span className="text-[0.8125rem] text-muted">{t.name}</span></div>
                <button className="btn btn-ghost !h-9 shrink-0 !px-3 !text-[0.8125rem]" onClick={() => act("requeue", { id: t.id })}>คืนเข้าคิว</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
