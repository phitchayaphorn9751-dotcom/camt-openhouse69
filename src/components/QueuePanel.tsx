"use client";
import { useState } from "react";
import { BRANCHES, STATUS_TEXT, branchOf, type MyQueue } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";

type Props = { queue: MyQueue; interests: string[]; onChange: () => Promise<void> };

/** เนื้อหาแถว "รับคิวปรึกษาพอร์ต": เลือกสาขา → ได้ตั๋วคิว → ดูสถานะสด ๆ (ไม่บังคับ น้องเลือกทำหรือไม่ก็ได้) */
export default function QueuePanel({ queue, interests, onChange }: Props) {
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const t = queue.ticket;
  const active = !!t && ["waiting", "requested", "called", "serving"].includes(t.status);

  async function call(method: "POST" | "PATCH", body: object, okTitle: string, okText?: string) {
    setBusy(true);
    try {
      const r = await fetch("/api/queue/ticket", { method, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { notify("error", "ทำรายการไม่สำเร็จ", j.error); return; }
      notify("success", okTitle, okText);
      setPick("");
      await onChange();
    } finally { setBusy(false); }
  }

  async function cancel() {
    if (!t) return;
    if (await confirmDialog("ยกเลิกคิวนี้?", "คุณจะเสียลำดับในคิว แต่รับคิวใหม่ได้ภายหลัง", { highlight: t.code, okLabel: "ยกเลิกคิว", danger: true })) {
      await call("PATCH", { id: t.id, action: "cancel" }, "ยกเลิกคิวแล้ว");
    }
  }

  if (active && t) {
    const b = branchOf(t.branch)!;
    const msg =
      t.status === "waiting" ? <>มีคิวรอก่อนหน้า <b>{t.ahead}</b> คิว</> :
      t.status === "requested" ? <>รุ่นพี่พร้อมแล้ว เจ้าหน้าที่กำลังเรียกคิว <b>เตรียมตัวได้เลย</b></> :
      t.status === "called" ? <>ถึงคิวของคุณแล้ว! ไปที่ <b>โต๊ะ {t.deskNum ?? "—"}</b> สาขา {t.branch}</> :
      <>กำลังรับคำปรึกษาที่ <b>โต๊ะ {t.deskNum ?? "—"}</b></>;
    return (
      <div className="px-4 pb-4 pt-1">
        <div className="rounded-2xl p-5 text-center text-white" style={{ background: `linear-gradient(135deg, ${b.ink}, ${b.color})`, boxShadow: `0 10px 24px ${b.color}55` }}>
          <div className="text-[0.8125rem] font-semibold opacity-90">หมายเลขคิวของคุณ · {b.name}</div>
          <div className="my-1 text-[3.25rem] font-extrabold leading-none tracking-tight">{t.code}</div>
          <span className="inline-block rounded-full border border-white/50 bg-white/20 px-3 py-1 text-[0.8125rem] font-bold">● {STATUS_TEXT[t.status]}</span>
          <p className="mt-3 rounded-xl bg-white/20 px-3 py-2 text-[0.875rem] leading-snug">{msg}</p>
        </div>
        <p className="mt-2 text-center text-[0.8125rem] text-muted">เจ้าหน้าที่จะเรียกคิวด้วยเสียง กรุณารอบริเวณจุดเรียกคิว</p>
        {t.status === "waiting" && <button type="button" disabled={busy} onClick={cancel} className="mx-auto mt-1 block text-[0.8125rem] font-semibold text-red-600 underline">ยกเลิกคิว</button>}
      </div>
    );
  }

  return (
    <div className="px-4 pb-4 pt-1">
      {t?.status === "skipped" && (
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-[0.875rem] text-amber-800">
          คิว <b>{t.code}</b> ถูกข้ามเพราะยังไม่มาที่โต๊ะ ถ้ายังต้องการปรึกษา กดคืนเข้าคิวได้ (ไปต่อท้ายแถว)
          <button type="button" disabled={busy} onClick={() => call("PATCH", { id: t.id, action: "requeue" }, "คืนเข้าคิวแล้ว", "ต่อท้ายแถวของสาขา")} className="btn mt-2 w-full">คืนเข้าคิว {t.code}</button>
        </div>
      )}
      {t?.status === "done" && <p className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-center text-[0.875rem] font-semibold text-emerald-700">✓ ปรึกษา {t.code} เสร็จแล้ว อยากคุยสาขาอื่นต่อก็รับคิวใหม่ได้</p>}
      <p className="mb-2 text-center text-[0.8125rem] text-muted">เลือกสาขาที่อยากปรึกษาพอร์ตกับรุ่นพี่ (ไม่บังคับ รับได้ครั้งละ 1 คิว)</p>
      <div className="space-y-2">
        {BRANCHES.map((b) => {
          const on = pick === b.id;
          return (
            <button
              key={b.id} type="button" onClick={() => setPick(b.id)} aria-pressed={on}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left"
              style={{ border: `2px solid ${on ? b.color : "#e9e4ef"}`, background: on ? b.soft : "#fff" }}
            >
              <span className="w-14 text-center text-[1.0625rem] font-extrabold" style={{ color: b.ink }}>{b.id}</span>
              <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-[#475569]">
                {b.name}
                <span className="block text-[0.75rem] text-muted">{interests.includes(b.id) && <b className="text-brand">★ สาขาที่คุณสนใจ · </b>}รอ {queue.waiting[b.id] ?? 0} คิว</span>
              </span>
              <span className="grid h-6 w-6 flex-none place-items-center rounded-full text-[0.8125rem] font-bold" style={{ background: on ? b.color : "#f1edf5", color: on ? "#fff" : "#9b89ac" }}>{on ? "✓" : "+"}</span>
            </button>
          );
        })}
      </div>
      <button type="button" disabled={!pick || busy} onClick={() => call("POST", { branch: pick }, "ได้รับคิวแล้ว", `สาขา ${pick}`)} className="btn mt-3 w-full">
        {busy ? "กำลังรับคิว..." : pick ? `รับคิวสาขา ${pick} →` : "เลือกสาขาก่อน"}
      </button>
    </div>
  );
}
