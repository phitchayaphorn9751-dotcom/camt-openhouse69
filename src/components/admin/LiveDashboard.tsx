"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon, { type IconName } from "@/components/admin/Icon";
import type { DashboardStats } from "@/lib/stats";
import { OVERVIEW_DAYS, SEGMENTS, type OvCell, type SegKey } from "@/lib/overview-types";

const POLL_MS = 5000; // ดึงตัวเลขใหม่ทุก 5 วินาที (เฉพาะตอนเปิดหน้านี้อยู่)
const DIGEST_MS = 30000; // สรุปแบบประเมินด้านล่างรีเฟรชทุก 30 วินาที
const n = (v: number) => v.toLocaleString("th-TH");
const pct = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
const clock = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Bangkok" });

type Card = { key: "registered" | "checkedIn" | "portfolio" | "surveyDone" | "rewardClaimed"; value: number; label: string; icon: IconName; grad: string; bar: string; hint: string; pct: number };

/**
 * Dashboard แบบสด: ลงทะเบียน / เข้างาน / ตอบแบบประเมิน / รับรางวัล
 * เลขเปลี่ยนเองโดยไม่ต้องรีเฟรช เลขที่เพิ่มขึ้นจะกระพริบสั้นๆ
 */

/** ภาพรวม: ตารางเดียว คอลัมน์หลัก สมัคร / เข้าร่วม / ปรึกษาพอร์ต แต่ละอันแยกย่อย รวม · 12 · 13 — สมัครล่วงหน้า + หน้างาน + สำนักพัฒ = ทั้งหมด (ไม่ซ้ำกัน) · Roblox เป็นอีกงาน แยกตารางล่าง */
const SUBS = [...OVERVIEW_DAYS.map((d) => ({ k: d, label: d.slice(8).replace(/^0/, "") + " พ.ย." }))];
const TINT: Record<string, string> = { reg: "bg-sky-50 text-sky-800", in: "bg-emerald-50 text-emerald-800", clinic: "bg-pink-50 text-pink-800" };
type Metric = { key: "reg" | "in" | "clinic"; label: string; hint?: string };
const METRICS: Metric[] = [{ key: "reg", label: "สมัคร" }, { key: "in", label: "เข้าร่วม" }, { key: "clinic", label: "ปรึกษาพอร์ต" }];

function OverviewTable({ first, rows, metrics, ov, strongKey }: { first: string; rows: { key: SegKey; label: string }[]; metrics: Metric[]; ov: DashboardStats["overview"]; strongKey?: SegKey }) {
  const cell = (c: OvCell, m: Metric) => n(c[m.key]);
  const edge = "border-l-2 border-line";
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[34rem] border-collapse text-[0.875rem]">
        <thead>
          <tr className="bg-surface-2 text-[0.8125rem] text-muted">
            <th rowSpan={2} className="bg-surface-2 px-3 py-2 text-left align-bottom font-bold">{first}</th>
            {metrics.map((m) => <th key={m.key} colSpan={SUBS.length} className={`${edge} ${TINT[m.key]} px-3 py-1.5 text-center font-extrabold`}>{m.label}</th>)}
          </tr>
          <tr className="bg-surface-2 text-[0.8125rem] text-muted">
            {metrics.flatMap((m) => SUBS.map((x, i) => <th key={m.key + x.k} className={`${i === 0 ? edge : "border-l border-line"} px-3 py-1.5 text-right font-semibold`}>{x.label}</th>))}
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.key} className={`border-t border-line ${g.key === strongKey ? "bg-orange-50/60 font-extrabold" : ""}`}>
              <td className="px-3 py-2">{g.label}</td>
              {metrics.flatMap((m) => SUBS.map((x, i) => <td key={m.key + x.k} className={`${i === 0 ? edge : "border-l border-line"} whitespace-nowrap px-3 py-2 text-right tabular-nums`}>{cell(ov[g.key][x.k], m)}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Overview({ s }: { s: DashboardStats }) {
  const [copied, setCopied] = useState(false);
  const ov = s.overview;
  if (!ov || !ov.all) return null;
  const main = SEGMENTS.filter((g) => g.key !== "rbx" && g.key !== "all");
  const total = SEGMENTS.find((g) => g.key === "all")!;
  const rbx = SEGMENTS.find((g) => g.key === "rbx")!;
  const sub = (g: { key: SegKey; label: string }, ms: Metric[]) => `- ${g.label}: ${ms.map((m) => `${m.label} ${SUBS.map((x) => `${x.label} ${n(ov[g.key][x.k][m.key])}`).join(" · ")}`).join(" | ")}`;
  const text = `${[...main, total].map((g) => sub(g, METRICS)).join("\n")}\n\nงาน Roblox (แยกอีกงาน)\n${sub(rbx, METRICS.slice(0, 2))}`;
  return (
    <section className="card p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[1rem] font-extrabold md:text-lg">ภาพรวมรายวัน</h2>
        <button onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">{copied ? "คัดลอกแล้ว ✓" : "คัดลอกเป็นข้อความ"}</button>
      </div>
      <div className="space-y-2.5">
        <OverviewTable first="งาน Open House" rows={[...main, total]} metrics={METRICS} ov={ov} strongKey="all" />
        <OverviewTable first="งาน Roblox (แยกอีกงาน)" rows={[rbx]} metrics={METRICS.slice(0, 2)} ov={ov} />
      </div>
      <p className="mt-3 text-[0.75rem] leading-relaxed text-muted">
        สมัครล่วงหน้า + สมัครหน้างาน + สมัครจากสำนักพัฒ = ทั้งหมด (แต่ละคนอยู่ในกลุ่มเดียว) · Roblox เป็นอีกงาน (ไม่มีการปรึกษาพอร์ต) นักเรียนหนึ่งคนเข้าร่วมได้ทั้งสองงาน จึงนับซ้อนกันได้และไม่นับ Roblox เป็นแถวรวมในยอดทั้งหมด · สมัคร = นับตามวันที่เลือกมาเยี่ยมชม (Roblox วันที่ 13 วันเดียว) ถ้าไม่มีข้อมูลใช้วันที่เช็คอิน · เข้าร่วม = วันที่สแกนเข้างาน (Roblox = สแกนเข้างาน Roblox) · ปรึกษาพอร์ต = จำนวนคิวที่ปรึกษาจริง (นับตามวันของบัตรคิว)
      </p>
    </section>
  );
}

export default function LiveDashboard({ initial, refreshDigest }: { initial: DashboardStats; refreshDigest: boolean }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [bump, setBump] = useState<string[]>([]);
  const [online, setOnline] = useState(true);
  const cur = useRef(initial);

  const poll = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    try {
      const r = await fetch("/api/admin/stats", { cache: "no-store" });
      if (r.status === 401) { router.replace("/login?next=/admin"); return; }
      if (!r.ok) throw new Error("bad");
      const next: DashboardStats = await r.json();
      const up = (["registered", "checkedIn", "surveyDone", "rewardClaimed"] as const).filter((k) => next[k] > cur.current[k]);
      cur.current = next;
      setS(next); setOnline(true);
      if (up.length) { setBump(up); setTimeout(() => setBump([]), 1300); }
    } catch { setOnline(false); }
  }, [router]);

  useEffect(() => {
    const t = setInterval(poll, POLL_MS);
    const onVis = () => { if (document.visibilityState === "visible") poll(); };
    document.addEventListener("visibilitychange", onVis);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    poll();
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [poll]);

  useEffect(() => {
    if (!refreshDigest) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, DIGEST_MS);
    return () => clearInterval(t);
  }, [refreshDigest, router]);

  const advance = Math.max(s.registered - s.walkin, 0);
    const rewardBase = s.surveyEnabled ? s.surveyDone : s.checkedIn;
  const cards: Card[] = [
    { key: "registered", value: s.registered, label: "ลงทะเบียนทั้งหมด", icon: "users", grad: "from-sky-50 to-sky-100/60 border-sky-200 text-sky-800", bar: "#0ea5e9", hint: `สมัครล่วงหน้า ${n(advance)} · Walk-in ${n(s.walkin)}`, pct: 100 },
    { key: "checkedIn", value: s.checkedIn, label: "เข้างานแล้ว", icon: "check", grad: "from-emerald-50 to-emerald-100/60 border-emerald-200 text-emerald-800", bar: "#10b981", hint: `${pct(s.checkedIn, s.registered)}% ของผู้ลงทะเบียน · ขาด ${n(Math.max(s.registered - s.checkedIn, 0))}`, pct: pct(s.checkedIn, s.registered) },
    { key: "portfolio", value: s.queue.done, label: "ปรึกษา Portfolio", icon: "queue", grad: "from-pink-50 to-pink-100/60 border-pink-200 text-pink-800", bar: "#ec4899", hint: `ออกบัตรคิว ${n(s.queue.issued)} · ยกเลิก ${n(s.queue.cancelled)}${s.queue.active ? ` · รอ ${n(s.queue.active)}` : ""}`, pct: pct(s.queue.done, s.queue.issued) },
    { key: "surveyDone", value: s.surveyDone, label: "ตอบแบบประเมินแล้ว", icon: "clipboard", grad: "from-violet-50 to-violet-100/60 border-violet-200 text-violet-800", bar: "#8b5cf6", hint: `${pct(s.surveyDone, s.checkedIn)}% ของผู้เข้างาน`, pct: pct(s.surveyDone, s.checkedIn) },
    { key: "rewardClaimed", value: s.rewardClaimed, label: "รับรางวัลแล้ว", icon: "gift", grad: "from-amber-50 to-orange-100/70 border-amber-200 text-amber-800", bar: "#f59e0b", hint: `สุ่มแล้ว ${n(s.prizes.drawn)}${s.prizes.left != null ? ` · เหลือ ${n(s.prizes.left)} ชิ้น` : ""}`, pct: pct(s.rewardClaimed, rewardBase) },
  ];

  return (
    <>
      <div className="flex items-center justify-between gap-3 text-[0.8125rem]">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${online ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
          <span className={`h-2 w-2 rounded-full ${online ? "animate-pulse bg-emerald-500" : "bg-red-500"}`} /> {online ? "Live" : "เชื่อมต่อไม่ได้"}
        </span>
        <span className="text-muted">อัปเดตล่าสุด {clock(s.at)} (อัตโนมัติทุก {POLL_MS / 1000} วินาที)</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.key} className={`relative min-w-0 overflow-hidden rounded-2xl border bg-gradient-to-br p-3.5 sm:p-4 md:p-5 ${c.grad} ${bump.includes(c.key) ? "stat-flash" : ""}`}>
            <div className="text-[0.8125rem] font-bold leading-tight sm:text-[0.875rem]">{c.label}</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-[2rem] font-extrabold leading-none tabular-nums sm:text-4xl">{n(c.value)}</span>
              <span className="text-[0.8125rem] font-semibold opacity-70">คน</span>
            </div>
            {c.key !== "registered" && (
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(c.pct, c.pct ? 3 : 0)}%`, background: c.bar }} />
              </div>
            )}
            <div className="mt-2 text-[0.8125rem] leading-snug opacity-80">{c.hint}</div>
            <Icon name={c.icon} size={64} className="absolute -bottom-2 right-3 hidden opacity-[.1] sm:block" />
          </div>
        ))}
      </div>

      <Overview s={s} />
    </>
  );
}
