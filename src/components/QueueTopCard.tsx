"use client";
import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import { branchOf, STATUS_TEXT, type MyQueue } from "@/lib/queue";
import { confirmDialog, notify } from "@/lib/toast";

/**
 * การ์ดคิวที่ปักไว้บนสุดของหน้าตั๋ว: โผล่เฉพาะเมื่อน้องสแกน QR รับคิวที่โต๊ะสาขาแล้ว (ไม่มีคิว = ไม่เห็นเลย)
 * แสดงเลขคิว สถานะ โต๊ะที่ถูกเรียก และจำนวนคิวที่รออยู่ข้างหน้า
 */
export default function QueueTopCard({ queue, onChange }: { queue: MyQueue; onChange: () => Promise<void> }) {
  const { t: tr } = useLang();
  const t = queue.ticket;
  const [busy, setBusy] = useState(false);
  if (queue.enabled && t?.voided) {
    return (
      <section className="mb-4">
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-900">
          <p className="text-[0.9375rem] font-extrabold">{tr("คิว {c} ถูกยกเลิก", { c: t.code })}</p>
          <p className="mt-0.5 text-[0.8125rem] leading-snug">{tr("เจ้าหน้าที่เรียกคิวแล้วแต่ยังไม่ได้ไปที่โต๊ะ หากยังต้องการปรึกษา สแกน QR รับคิวหน้างานใหม่ได้เลย")}</p>
        </div>
      </section>
    );
  }
  if (!queue.enabled || !t || !["waiting", "requested", "called", "serving", "skipped"].includes(t.status)) return null;
  const b = branchOf(t.branch);

  async function patch(action: "cancel" | "requeue", okTitle: string) {
    setBusy(true);
    try {
      const r = await fetch("/api/queue/ticket", { method: "PATCH", body: JSON.stringify({ id: t!.id, action }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) notify("error", tr("ทำรายการไม่สำเร็จ"), j.error ? tr(j.error) : undefined); else notify("success", okTitle);
      await onChange();
    } finally { setBusy(false); }
  }
  async function cancel() {
    if (await confirmDialog(tr("ยกเลิกคิวนี้?"), tr("คุณจะเสียลำดับในคิว แต่สแกนรับคิวใหม่ได้ภายหลัง"), { highlight: t!.code, okLabel: tr("ยกเลิกคิว"), danger: true })) await patch("cancel", tr("ยกเลิกคิวแล้ว"));
  }

  const skipped = t.status === "skipped";
  const called = t.status === "called" || t.status === "serving";
  const badge = skipped ? tr("ถูกข้ามคิว") : t.status === "waiting" ? tr("กำลังรอคิว") : tr(STATUS_TEXT[t.status]);
  const msg =
    skipped ? tr("ยังไม่ได้มาที่โต๊ะ ถ้ายังต้องการปรึกษา กดคืนเข้าคิวได้ (ไปต่อท้ายแถว)") :
    t.status === "waiting" ? tr("มีคิวรอก่อนหน้า {n} คิว", { n: t.ahead }) :
    t.status === "requested" ? tr("รุ่นพี่พร้อมแล้ว เจ้าหน้าที่กำลังเรียกคิว เตรียมตัวได้เลย") :
    t.status === "called" ? tr("ถึงคิวของคุณแล้ว! เชิญที่โต๊ะ {n} สาขา {b}", { n: t.deskNum ?? "—", b: t.branch }) :
    tr("กำลังรับคำปรึกษาที่โต๊ะ {n}", { n: t.deskNum ?? "—" });

  return (
    <section className="mb-4">
      <div
        className={`relative overflow-hidden rounded-3xl border-2 border-[#00f0ff] p-5 text-white shadow-[0_14px_30px_-6px_rgba(0,0,0,.65)] ${called ? "queue-glow" : ""}`}
        style={{ background: "linear-gradient(135deg,#0a79e0,#0a4fb5 55%,#083a8c)" }}
      >
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[0.6875rem] font-bold uppercase tracking-wider text-sky-100">✦ Portfolio consultation</span>
            <span className="block truncate text-[0.875rem] font-semibold">{b?.name ?? t.branch}</span>
          </div>
          <span className={`shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[0.6875rem] font-black text-blue-700 ${skipped ? "" : "animate-pulse"}`}>● {badge}</span>
        </div>
        <div className="relative mt-4 flex items-end justify-between gap-3 border-t border-white/25 pt-3.5">
          <div>
            <span className="block font-mono text-[0.6875rem] uppercase tracking-widest text-sky-100">{tr("หมายเลขคิวของคุณ")}</span>
            <span className="font-tech text-[2.25rem] font-black leading-none tracking-wider ">{t.code}</span>
          </div>
          <div className="text-right">
            <span className="block font-mono text-[0.6875rem] uppercase tracking-widest text-sky-100">{t.deskNum ? tr("โต๊ะปรึกษา") : tr("คิวก่อนหน้า")}</span>
            <span className="font-tech inline-block rounded-xl border border-white/70 bg-white/15 px-3 py-0.5 text-[1.375rem] font-black text-white">{t.deskNum ? tr("โต๊ะ {n}", { n: t.deskNum }) : t.status === "waiting" ? t.ahead : "—"}</span>
          </div>
        </div>
        <p className="relative mt-3 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-[0.8125rem] leading-snug text-white">{msg}</p>
        {t.status === "waiting" && t.eta && (
          <div className="relative mt-2 rounded-xl border border-amber-200/60 bg-amber-300/20 px-3 py-2 text-white">
            <p className="text-[0.9375rem] font-extrabold leading-snug">⏱ {tr("รอประมาณ")} {t.eta.low > 0 ? `${t.eta.low}–${t.eta.high}` : tr("ไม่เกิน {n}", { n: t.eta.high })} {tr("นาที")}</p>
            <p className="mt-0.5 text-[0.6875rem] leading-snug text-sky-100">{tr("เป็นเวลาโดยประมาณเท่านั้น อาจเร็วหรือช้ากว่านี้ตามหน้างาน")}</p>
          </div>
        )}
        {skipped && <button type="button" disabled={busy} onClick={() => patch("requeue", tr("คืนเข้าคิวแล้ว"))} className="relative mt-3 w-full rounded-xl bg-gradient-to-r from-white to-sky-100 py-2.5 text-[0.9375rem] font-black text-blue-700 disabled:opacity-60">{tr("คืนเข้าคิว")} {t.code}</button>}
      </div>
      <div className="flex items-center justify-between gap-3 px-2 pt-1.5 text-[0.75rem] text-muted">
        <span>💡 {tr("เดินดูบูธอื่นได้ ระบบอัปเดตคิวให้อัตโนมัติ เจ้าหน้าที่จะเรียกด้วยเสียง")}</span>
        {(t.status === "waiting" || skipped) && <button type="button" disabled={busy} onClick={cancel} className="shrink-0 text-[0.75rem] font-semibold text-red-600 underline">{tr("ยกเลิกคิว")}</button>}
      </div>
    </section>
  );
}
