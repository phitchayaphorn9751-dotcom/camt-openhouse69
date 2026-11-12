"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { BRANCHES } from "@/lib/queue";
import { notify } from "@/lib/toast";

/**
 * หน้าหลังสแกน QR รับคิว (ใบเดียวทุกสาขา): เลือกสาขาที่อยากปรึกษา แล้วกด "รับบัตรคิว"
 * เลือกได้ครั้งละ 1 สาขา เสร็จแล้วพาไปหน้าตั๋วที่มีบัตรคิวปักอยู่บนสุด
 */
export default function QueuePick({ token, waiting, closed = [], interests, problem }: { token: string; waiting: Record<string, number>; closed?: string[]; interests: string[]; problem?: "invalid" | "notCheckedIn" }) {
  const router = useRouter();
  const { t } = useLang();
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);

  if (problem) {
    return (
      <section className="card p-6 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-3xl">⚠️</div>
        <p className="mt-3 font-bold">{problem === "invalid" ? t("QR รับคิวไม่ถูกต้อง กรุณาสแกน QR รับคิวที่หน้างานอีกครั้ง") : t("ต้องเช็คอินที่งานก่อนจึงจะรับคิวได้")}</p>
        <div className="mt-4 flex flex-col gap-2">
          <Link href="/my" className="btn">{t("ไปที่ตั๋วของฉัน")}</Link>
          <Link href="/my/scan" className="btn btn-ghost">{t("สแกนใหม่")}</Link>
        </div>
      </section>
    );
  }

  async function submit() {
    if (!pick) return;
    setBusy(true);
    try {
      const r = await fetch("/api/queue/ticket", { method: "POST", body: JSON.stringify({ token, branch: pick }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { notify("error", t("รับคิวไม่สำเร็จ"), j.error ? t(j.error) : undefined); setBusy(false); return; }
      notify("success", t("ได้รับคิวแล้ว"), t("สาขา {b}", { b: pick }));
      router.replace("/my");
      router.refresh();
    } catch {
      notify("error", t("เชื่อมต่อไม่ได้"), t("กรุณาลองใหม่"));
      setBusy(false);
    }
  }

  return (
    <section className="card p-5">
      <h2 className="text-[1.125rem] font-extrabold">{t("อยากปรึกษาพอร์ตสาขาไหน?")}</h2>
      <p className="mt-0.5 text-[0.8125rem] text-muted">{t("เลือกได้ครั้งละ 1 สาขา · ไม่ต้องกรอกชื่อหรือเบอร์โทร")}</p>
      <div className="mt-4 space-y-2">
        {BRANCHES.filter((b) => !closed.includes(b.id)).map((b) => {
          const on = pick === b.id;
          return (
            <button
              key={b.id} type="button" onClick={() => setPick(b.id)} aria-pressed={on}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left"
              style={{ border: `2px solid ${on ? b.color : "rgba(148,163,184,.35)"}`, background: on ? b.soft : "transparent" }}
            >
              <span className="w-14 text-center text-[1.0625rem] font-extrabold" style={{ color: on ? b.ink : b.color }}>{b.id}</span>
              <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-body" style={on ? { color: b.ink } : undefined}>
                {b.name}
                <span className="block text-[0.75rem] opacity-80">{interests.includes(b.id) && <b>★ </b>}{t("รอ {n} คิว", { n: waiting[b.id] ?? 0 })}</span>
              </span>
              <span className="grid h-6 w-6 flex-none place-items-center rounded-full text-[0.8125rem] font-bold" style={{ background: on ? b.color : "rgba(148,163,184,.25)", color: on ? "#fff" : "#94a3b8" }}>{on ? "✓" : "+"}</span>
            </button>
          );
        })}
      </div>
      {closed.length >= BRANCHES.length && <p className="mt-4 rounded-xl bg-amber-50 px-3 py-3 text-center text-[0.875rem] font-semibold text-amber-800">{t("ขณะนี้ปิดรับปรึกษาทุกสาขาแล้ว")}</p>}
      <button type="button" className="btn mt-4 w-full" disabled={!pick || busy} onClick={submit}>
        {busy ? t("กำลังรับคิว...") : pick ? t("รับบัตรคิวสาขา {b} →", { b: pick }) : t("เลือกสาขาก่อน")}
      </button>
    </section>
  );
}
