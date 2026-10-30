"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import QueuePanel from "@/components/QueuePanel";
import RewardTicket from "@/components/RewardTicket";
import type { MyQueue } from "@/lib/queue";
import { notify } from "@/lib/toast";

type Flow = { checkedIn: boolean; surveyEnabled: boolean; surveyDone: boolean; claimed: boolean };
type Row = { key: "checkin" | "queue" | "survey" | "reward"; title: string; done: boolean; locked: boolean; sub: string; optional?: boolean };

const BRACKET = { position: "absolute", width: 22, height: 22, borderColor: "#f15a24", borderStyle: "solid", borderWidth: 0 } as const;

function queueSub(f: Flow, q: MyQueue): string {
  if (!f.checkedIn) return "เช็คอินก่อนจึงจะรับคิวได้";
  const t = q.ticket;
  if (!t) return "ไม่บังคับ · สแกน QR ที่โต๊ะสาขาเพื่อรับคิว";
  if (t.status === "waiting") return `${t.code} · รออีก ${t.ahead} คิว`;
  if (t.status === "requested") return `${t.code} · กำลังเรียกคิว`;
  if (t.status === "called") return `${t.code} · ไปที่โต๊ะ ${t.deskNum ?? "—"}`;
  if (t.status === "serving") return `${t.code} · กำลังปรึกษา`;
  if (t.status === "skipped") return `${t.code} · ถูกข้าม กดคืนเข้าคิวได้`;
  if (t.status === "done") return "ปรึกษาเสร็จแล้ว · รับคิวสาขาอื่นได้";
  return "ไม่บังคับ · สแกน QR ที่โต๊ะสาขาเพื่อรับคิว";
}

function buildRows(f: Flow, q: MyQueue): Row[] {
  const rewardLocked = !f.checkedIn || (f.surveyEnabled && !f.surveyDone);
  const rows: Row[] = [
    { key: "checkin", title: "สแกนเช็คอิน", done: f.checkedIn, locked: false, sub: f.checkedIn ? "เช็คอินแล้ว" : "แสดง QR ให้เจ้าหน้าที่สแกน" },
  ];
  if (q.enabled) {
    rows.push({ key: "queue", title: "รับคิวปรึกษาพอร์ต", done: q.ticket?.status === "done", locked: !f.checkedIn, sub: queueSub(f, q), optional: true });
  }
  if (f.surveyEnabled) {
    rows.push({
      key: "survey", title: "ทำแบบประเมิน", done: f.surveyDone, locked: !f.checkedIn,
      sub: f.surveyDone ? "ขอบคุณที่ทำแบบประเมิน" : f.checkedIn ? "เพื่อรับสิทธิ์ลุ้นของรางวัล" : "เช็คอินก่อนจึงจะทำได้",
    });
  }
  rows.push({
    key: "reward", title: "รับรางวัล", done: f.claimed, locked: rewardLocked,
    sub: f.claimed ? "รับของที่ระลึกแล้ว" : !rewardLocked ? "แสดงตั๋วให้เจ้าหน้าที่" : !f.checkedIn ? "เช็คอินก่อนจึงจะรับได้" : "ทำแบบประเมินก่อนจึงจะรับได้",
  });
  return rows;
}

function Badge({ done, locked, n }: { done: boolean; locked: boolean; n: number }) {
  if (done) return <span className="grid h-9 w-9 flex-none place-items-center rounded-full border border-emerald-200 bg-emerald-100 text-[1.0625rem] font-bold text-emerald-600">✓</span>;
  if (locked) {
    return (
      <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-surface text-muted">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
      </span>
    );
  }
  return <span className="grid h-9 w-9 flex-none place-items-center rounded-full text-[1rem] font-extrabold text-white" style={{ background: "linear-gradient(135deg,#f15a24,#f59e0b)" }}>{n}</span>;
}

/**
 * หน้า "บัตรผ่าน" แบบ Accordion: 3 แถว (เช็คอิน / ประเมิน / รับรางวัล)
 * ขั้นปัจจุบันขยายออก ขั้นที่เสร็จแล้วพับเก็บพร้อมเครื่องหมายถูก ขั้นที่ยังไม่ถึงล็อกไว้ และปลดล็อกพร้อมแอนิเมชันเมื่อถึงคิว
 */
export default function PassAccordion({
  flow, name, school, slot, code, qr, claimedAt, queue: initialQueue,
}: { flow: Flow; name: string; school: string | null; slot: string | null; code: string; qr: string; claimedAt: string | null; queue: MyQueue }) {
  const [queue, setQueue] = useState(initialQueue);
  const rows = buildRows(flow, queue);
  const qIdx = rows.findIndex((r) => r.key === "queue");
  const qStatus = queue.ticket?.status ?? "";
  const qActive = ["waiting", "requested", "called", "serving"].includes(qStatus);
  const firstOpen = rows.findIndex((r) => !r.done && !r.optional);
  const cur = firstOpen === -1 ? rows.length - 1 : firstOpen;

  // เมื่อขั้นปัจจุบันเปลี่ยน (เช่น เจ้าหน้าที่สแกนเช็คอิน) ให้ขยายแถวใหม่ทันที
  const [prev, setPrev] = useState(cur);
  const [open, setOpen] = useState<number>(cur);
  const [pop, setPop] = useState(-1);
  if (cur !== prev) { setPrev(cur); setOpen(cur); setPop(cur); }

  // สถานะคิวเปลี่ยน (เช่น ถูกเรียก) → เปิดแถวคิวให้เห็นทันที
  const [prevQ, setPrevQ] = useState(qStatus);
  if (qStatus !== prevQ) { setPrevQ(qStatus); if (qIdx >= 0 && (qStatus === "requested" || qStatus === "called")) setOpen(qIdx); }
  const notified = useRef(qStatus);
  useEffect(() => {
    if (notified.current === qStatus) return;
    notified.current = qStatus;
    if (qStatus === "called") {
      notify("success", "ถึงคิวของคุณแล้ว!", `ไปที่โต๊ะ ${queue.ticket?.deskNum ?? ""} สาขา ${queue.ticket?.branch ?? ""}`);
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* ไม่รองรับ */ }
    }
  }, [qStatus, queue.ticket]);

  async function refreshQueue() {
    try {
      const r = await fetch("/api/queue/ticket", { cache: "no-store" });
      if (r.ok) setQueue(await r.json());
    } catch { /* ลองใหม่รอบถัดไป */ }
  }
  // มีคิวที่ใช้งานอยู่ → อัปเดตสถานะทุก 4 วินาที (ถูกเรียกแล้วถี่ขึ้น) และเมื่อกลับมาเปิดหน้า
  useEffect(() => {
    if (!flow.checkedIn) return;
    const tick = () => { if (document.visibilityState === "visible") void refreshQueue(); };
    document.addEventListener("visibilitychange", tick);
    const t = qActive ? setInterval(tick, qStatus === "waiting" ? 5000 : 3000) : undefined;
    return () => { document.removeEventListener("visibilitychange", tick); if (t) clearInterval(t); };
  }, [flow.checkedIn, qActive, qStatus]);

  // แจ้งเตือนกลางจอเมื่อปลดล็อกขั้นถัดไป (ไม่แจ้งตอนเปิดหน้าครั้งแรก)
  const seen = useRef(cur);
  useEffect(() => {
    if (cur > seen.current) {
      const k = rows[cur]?.key;
      if (k === "survey") notify("success", "เช็คอินสำเร็จ", "ยินดีต้อนรับ! ปลดล็อกแบบประเมินแล้ว");
      else if (k === "reward") notify("success", "ปลดล็อกตั๋วรางวัลแล้ว", "แสดงตั๋วให้เจ้าหน้าที่ได้เลย");
    }
    seen.current = cur;
  }, [cur, rows]);

  function body(r: Row) {
    if (r.key === "checkin") {
      return (
        <>
          <p className="hidden px-5 pb-5 pt-1 text-center text-[0.875rem] text-muted lg:block">
            {r.done ? "✓ เช็คอินแล้ว" : "แสดง QR ในบัตรประจำตัวด้านขวาให้เจ้าหน้าที่สแกน"} →
          </p>
          <div className="px-5 pb-5 pt-1 text-center lg:hidden">
            <p className="text-[1.1875rem] font-extrabold leading-tight">{name}</p>
            {school && <p className="mt-0.5 text-[0.8125rem] text-muted">{school}</p>}
            {slot && <p className="mt-2 inline-block rounded-lg bg-orange-50 px-3 py-1 text-[0.8125rem] font-semibold text-brand">รอบเยี่ยมชม {slot}</p>}
            <div className="relative mx-auto mt-3 w-full max-w-60 rounded-2xl bg-white p-3">
              <span style={{ ...BRACKET, top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 }} />
              <span style={{ ...BRACKET, top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 }} />
              <span style={{ ...BRACKET, bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 }} />
              <span style={{ ...BRACKET, bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`QR ${code}`} className="block aspect-square w-full" />
            </div>
            {r.done && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-1.5 text-[0.875rem] font-bold text-emerald-600">✓ เช็คอินแล้ว</p>}
            <p className="mt-3 inline-block rounded-xl bg-surface-2 px-4 py-1.5 font-mono text-[1.0625rem] font-bold tracking-[.28em]">{code}</p>
          </div>
        </>
      );
    }
    if (r.key === "queue") return <QueuePanel queue={queue} onChange={refreshQueue} />;
    if (r.key === "survey") {
      if (r.done) {
        return <p className="px-5 pb-5 pt-1 text-center text-[0.875rem] text-muted">ขอบคุณที่ร่วมตอบแบบประเมิน ตั๋วแลกของรางวัลของคุณพร้อมแล้ว</p>;
      }
      return (
        <div className="px-5 pb-5 pt-1 text-center">
          <Link
            href="/my/scan"
            className="block rounded-2xl px-5 py-5 text-white active:scale-[.99]"
            style={{ background: "linear-gradient(135deg,#f15a24,#f59e0b)", boxShadow: "0 10px 24px rgba(241,90,36,.35)" }}
          >
            <span className="block text-[1.75rem] leading-none">📷</span>
            <span className="mt-2 block text-[1.125rem] font-extrabold leading-snug">สแกน QR แบบประเมิน</span>
          </Link>
          <p className="mt-3 text-[0.8125rem] leading-snug text-muted">โปรดทำหลังเยี่ยมชมงานเรียบร้อยแล้ว · สแกน QR ที่ติดไว้ในงาน</p>
          <Link href="/survey" className="mt-1 inline-block text-[0.8125rem] font-semibold text-brand underline">ไม่มี QR ใกล้ตัว? ทำแบบประเมินบนเว็บ</Link>
        </div>
      );
    }
    // reward
    return (
      <div className="px-3 pb-4 pt-1">
        <RewardTicket claimedAt={claimedAt} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((r, i) => {
        const expandable = !r.locked;
        const isOpen = open === i && expandable;
        return (
          <section
            key={r.key}
            className={`overflow-hidden rounded-2xl border ${r.locked ? "border-line bg-surface-2 opacity-70" : `bg-surface text-ink ${isOpen ? "border-orange-200 shadow-[var(--shadow)]" : "border-line shadow-sm"}`} ${pop === i ? "pass-unlock" : ""}`}
            onAnimationEnd={() => pop === i && setPop(-1)}
          >
            <button
              type="button" disabled={!expandable} aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? -1 : i)}
              className={`flex w-full items-center gap-3 px-4 text-left ${isOpen ? "py-3.5" : "py-2.5"}`}
            >
              <Badge done={r.done} locked={r.locked} n={i + 1} />
              <span className="min-w-0 flex-1">
                <span className="block text-[1rem] font-extrabold leading-tight text-ink">{r.title}</span>
                <span className="block text-[0.8125rem] leading-snug text-muted">{r.sub}</span>
              </span>
              {expandable && (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ transition: "transform .25s", transform: isOpen ? "rotate(180deg)" : "none" }}><path d="M6 9l6 6 6-6" /></svg>
              )}
            </button>
            <div className="acc-body" data-open={isOpen}>
              <div className="acc-inner">{expandable && body(r)}</div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
