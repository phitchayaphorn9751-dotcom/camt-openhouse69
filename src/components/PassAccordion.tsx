"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import RewardTicket from "@/components/RewardTicket";
import { notify } from "@/lib/toast";

type Flow = { checkedIn: boolean; surveyEnabled: boolean; surveyDone: boolean; claimed: boolean };
type Row = { key: "checkin" | "survey" | "reward"; title: string; done: boolean; locked: boolean; sub: string };

const BRACKET = { position: "absolute", width: 22, height: 22, borderColor: "#f15a24", borderStyle: "solid", borderWidth: 0 } as const;

function buildRows(f: Flow): Row[] {
  const rewardLocked = !f.checkedIn || (f.surveyEnabled && !f.surveyDone);
  const rows: Row[] = [
    { key: "checkin", title: "สแกนเช็คอิน", done: f.checkedIn, locked: false, sub: f.checkedIn ? "เช็คอินแล้ว" : "แสดง QR ให้เจ้าหน้าที่สแกน" },
  ];
  if (f.surveyEnabled) {
    rows.push({
      key: "survey", title: "ทำแบบประเมิน", done: f.surveyDone, locked: !f.checkedIn,
      sub: f.surveyDone ? "ขอบคุณที่ทำแบบประเมิน" : f.checkedIn ? "ทำเพื่อรับตั๋วของรางวัล" : "เช็คอินก่อนจึงจะทำได้",
    });
  }
  rows.push({
    key: "reward", title: "รับรางวัล", done: f.claimed, locked: rewardLocked,
    sub: f.claimed ? "รับของที่ระลึกแล้ว" : !rewardLocked ? "แสดงตั๋วให้เจ้าหน้าที่" : !f.checkedIn ? "เช็คอินก่อนจึงจะรับได้" : "ทำแบบประเมินก่อนจึงจะรับได้",
  });
  return rows;
}

function Badge({ done, locked, n }: { done: boolean; locked: boolean; n: number }) {
  if (done) return <span className="grid h-9 w-9 flex-none place-items-center rounded-full border border-emerald-200 bg-emerald-100 text-[17px] font-bold text-emerald-600">✓</span>;
  if (locked) {
    return (
      <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white/25 text-white">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
      </span>
    );
  }
  return <span className="grid h-9 w-9 flex-none place-items-center rounded-full text-[16px] font-extrabold text-white" style={{ background: "linear-gradient(135deg,#f15a24,#f59e0b)" }}>{n}</span>;
}

/**
 * หน้า "บัตรผ่าน" แบบ Accordion: 3 แถว (เช็คอิน / ประเมิน / รับรางวัล)
 * ขั้นปัจจุบันขยายออก ขั้นที่เสร็จแล้วพับเก็บพร้อมเครื่องหมายถูก ขั้นที่ยังไม่ถึงล็อกไว้ และปลดล็อกพร้อมแอนิเมชันเมื่อถึงคิว
 */
export default function PassAccordion({
  flow, name, school, slot, code, qr, claimedAt,
}: { flow: Flow; name: string; school: string | null; slot: string | null; code: string; qr: string; claimedAt: string | null }) {
  const rows = buildRows(flow);
  const firstOpen = rows.findIndex((r) => !r.done);
  const cur = firstOpen === -1 ? rows.length - 1 : firstOpen;

  // เมื่อขั้นปัจจุบันเปลี่ยน (เช่น เจ้าหน้าที่สแกนเช็คอิน) ให้ขยายแถวใหม่ทันที
  const [prev, setPrev] = useState(cur);
  const [open, setOpen] = useState<number>(cur);
  const [pop, setPop] = useState(-1);
  if (cur !== prev) { setPrev(cur); setOpen(cur); setPop(cur); }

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
        <div className="px-5 pb-5 pt-1 text-center">
          <p className="text-[19px] font-extrabold leading-tight text-[#1b2a4a]">{name}</p>
          {school && <p className="mt-0.5 text-[13px] text-muted">{school}</p>}
          {slot && <p className="mt-2 inline-block rounded-lg bg-orange-50 px-3 py-1 text-[12px] font-semibold text-orange-600">รอบเยี่ยมชม {slot}</p>}
          <div className="relative mx-auto mt-3 w-full max-w-60 p-2.5">
            <span style={{ ...BRACKET, top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 }} />
            <span style={{ ...BRACKET, top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 }} />
            <span style={{ ...BRACKET, bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 }} />
            <span style={{ ...BRACKET, bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR ${code}`} className="block aspect-square w-full" />
          </div>
          {r.done && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-1.5 text-[14px] font-bold text-emerald-600">✓ เช็คอินแล้ว</p>}
          <p className="mt-3 inline-block rounded-xl bg-slate-100 px-4 py-1.5 font-mono text-[17px] font-bold tracking-[.28em] text-slate-900">{code}</p>
        </div>
      );
    }
    if (r.key === "survey") {
      if (r.done) {
        return <p className="px-5 pb-5 pt-1 text-center text-[14px] text-muted">ขอบคุณที่ร่วมตอบแบบประเมิน ตั๋วแลกของรางวัลของคุณพร้อมแล้ว</p>;
      }
      return (
        <div className="px-5 pb-5 pt-1 text-center">
          <Link
            href="/survey"
            className="block rounded-2xl px-5 py-5 text-white active:scale-[.99]"
            style={{ background: "linear-gradient(135deg,#f15a24,#f59e0b)", boxShadow: "0 10px 24px rgba(241,90,36,.35)" }}
          >
            <span className="block text-[28px] leading-none">📝</span>
            <span className="mt-2 block text-[18px] font-extrabold leading-snug">กดทำแบบประเมิน</span>
            <span className="block text-[14px] font-semibold text-white/90">(เพื่อรับตั๋วของรางวัล)</span>
          </Link>
          <p className="mt-3 text-[13px] leading-snug text-muted">ทำหลังเยี่ยมชมงานเสร็จ ทำที่นี่ได้เลย หรือสแกน QR แบบประเมินที่หน้างาน</p>
        </div>
      );
    }
    // reward
    return (
      <div className="px-3 pb-4 pt-1">
        <RewardTicket name={name} school={school} claimedAt={claimedAt} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((r, i) => {
        // ตั๋วรางวัล: เมื่อปลดล็อกแล้วแสดงเป็นตั๋วแนวตั้งเต็มใบ ไม่ใส่ในกล่องแถว
        if (r.key === "reward" && !r.locked) {
          return (
            <div key={r.key} className={pop === i ? "pass-unlock" : ""} onAnimationEnd={() => pop === i && setPop(-1)} style={{ borderRadius: 18 }}>
              <RewardTicket name={name} school={school} claimedAt={claimedAt} />
            </div>
          );
        }
        const expandable = !r.locked;
        const isOpen = open === i && expandable;
        return (
          <section
            key={r.key}
            className={`overflow-hidden rounded-2xl ${r.locked ? "border border-white/30 bg-white/15 text-white backdrop-blur-md" : `border border-white/50 bg-white/95 text-ink backdrop-blur-md ${isOpen ? "shadow-[0_12px_32px_rgb(80_30_0/.25)]" : "shadow-sm"}`} ${pop === i ? "pass-unlock" : ""}`}
            onAnimationEnd={() => pop === i && setPop(-1)}
          >
            <button
              type="button" disabled={!expandable} aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? -1 : i)}
              className={`flex w-full items-center gap-3 px-4 text-left ${isOpen ? "py-3.5" : "py-2.5"}`}
            >
              <Badge done={r.done} locked={r.locked} n={i + 1} />
              <span className="min-w-0 flex-1">
                <span className={`block text-[16px] font-extrabold leading-tight ${r.locked ? "text-white" : "text-[#1b2a4a]"}`}>{r.title}</span>
                <span className={`block text-[13px] leading-snug ${r.locked ? "text-white/80" : "text-muted"}`}>{r.sub}</span>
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
