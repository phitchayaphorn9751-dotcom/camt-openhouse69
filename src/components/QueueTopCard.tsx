"use client";
import { useState } from "react";
import { branchOf, STATUS_TEXT, type MyQueue } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";

/**
 * การ์ดคิวที่ปักไว้บนสุดของหน้าตั๋ว: โผล่เฉพาะเมื่อน้องสแกน QR รับคิวที่โต๊ะสาขาแล้ว (ไม่มีคิว = ไม่เห็นเลย)
 * แสดงเลขคิว สถานะ โต๊ะที่ถูกเรียก และจำนวนคิวที่รออยู่ข้างหน้า
 */
export default function QueueTopCard({ queue, onChange }: { queue: MyQueue; onChange: () => Promise<void> }) {
  const t = queue.ticket;
  const [busy, setBusy] = useState(false);
  if (!queue.enabled || !t || !["waiting", "requested", "called", "serving", "skipped"].includes(t.status)) return null;
  const b = branchOf(t.branch);

  async function patch(action: "cancel" | "requeue", okTitle: string) {
    setBusy(true);
    try {
      const r = await fetch("/api/queue/ticket", { method: "PATCH", body: JSON.stringify({ id: t!.id, action }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) notify("error", "ทำรายการไม่สำเร็จ", j.error); else notify("success", okTitle);
      await onChange();
    } finally { setBusy(false); }
  }
  async function cancel() {
    if (await confirmDialog("ยกเลิกคิวนี้?", "คุณจะเสียลำดับในคิว แต่สแกนรับคิวใหม่ได้ภายหลัง", { highlight: t!.code, okLabel: "ยกเลิกคิว", danger: true })) await patch("cancel", "ยกเลิกคิวแล้ว");
  }

  const skipped = t.status === "skipped";
  const called = t.status === "called" || t.status === "serving";
  const badge = skipped ? "ถูกข้ามคิว" : t.status === "waiting" ? "กำลังรอคิว" : STATUS_TEXT[t.status];
  const msg =
    skipped ? "ยังไม่ได้มาที่โต๊ะ ถ้ายังต้องการปรึกษา กดคืนเข้าคิวได้ (ไปต่อท้ายแถว)" :
    t.status === "waiting" ? `มีคิวรอก่อนหน้า ${t.ahead} คิว` :
    t.status === "requested" ? "รุ่นพี่พร้อมแล้ว เจ้าหน้าที่กำลังเรียกคิว เตรียมตัวได้เลย" :
    t.status === "called" ? `ถึงคิวของคุณแล้ว! เชิญที่โต๊ะ ${t.deskNum ?? "—"} สาขา ${t.branch}` :
    `กำลังรับคำปรึกษาที่โต๊ะ ${t.deskNum ?? "—"}`;

  return (
    <section className="mb-4">
      <div
        className="relative overflow-hidden rounded-3xl border-2 border-orange-300 p-5 text-white shadow-lg"
        style={{ background: "linear-gradient(135deg,#f59e0b,#f97316 50%,#f43f5e)", animation: called ? "queue-pulse 2.4s infinite ease-in-out" : undefined }}
      >
        <div aria-hidden className="pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 rounded-full bg-white/10" />
        <div aria-hidden className="pointer-events-none absolute -left-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[0.6875rem] font-bold uppercase tracking-wider text-orange-100">บัตรคิวตรวจพอร์ตโฟลิโอ</span>
            <span className="block truncate text-[0.875rem] font-semibold">{b?.name ?? t.branch}</span>
          </div>
          <span className={`shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[0.6875rem] font-extrabold text-orange-600 ${skipped ? "" : "animate-pulse"}`}>● {badge}</span>
        </div>
        <div className="relative mt-4 flex items-end justify-between gap-3 border-t border-white/20 pt-3">
          <div>
            <span className="block font-mono text-[0.6875rem] text-orange-100">YOUR QUEUE</span>
            <span className="text-[2.5rem] font-black leading-none tracking-tight">{t.code}</span>
          </div>
          <div className="text-right">
            <span className="block font-mono text-[0.6875rem] text-orange-100">{t.deskNum ? "โต๊ะปรึกษา" : "คิวก่อนหน้า"}</span>
            <span className="inline-block rounded-xl bg-white/20 px-3 py-0.5 text-[1.5rem] font-bold">{t.deskNum ? `โต๊ะ ${t.deskNum}` : t.status === "waiting" ? t.ahead : "—"}</span>
          </div>
        </div>
        <p className="relative mt-3 rounded-xl bg-white/15 px-3 py-2 text-[0.8125rem] leading-snug">{msg}</p>
        {skipped && <button type="button" disabled={busy} onClick={() => patch("requeue", "คืนเข้าคิวแล้ว")} className="relative mt-3 w-full rounded-xl bg-white py-2.5 text-[0.9375rem] font-extrabold text-orange-600 disabled:opacity-60">คืนเข้าคิว {t.code}</button>}
      </div>
      <div className="flex items-center justify-between gap-3 px-2 pt-1.5 text-[0.75rem] text-muted">
        <span>💡 เดินดูบูธอื่นได้ ระบบอัปเดตคิวให้อัตโนมัติ เจ้าหน้าที่จะเรียกด้วยเสียง</span>
        {(t.status === "waiting" || skipped) && <button type="button" disabled={busy} onClick={cancel} className="shrink-0 text-[0.75rem] font-semibold text-red-600 underline">ยกเลิกคิว</button>}
      </div>
    </section>
  );
}
