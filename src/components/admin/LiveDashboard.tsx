"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon, { type IconName } from "@/components/admin/Icon";
import type { DashboardStats } from "@/lib/stats";

const POLL_MS = 5000; // ดึงตัวเลขใหม่ทุก 5 วินาที (เฉพาะตอนเปิดหน้านี้อยู่)
const DIGEST_MS = 30000; // สรุปแบบประเมินด้านล่างรีเฟรชทุก 30 วินาที
const n = (v: number) => v.toLocaleString("th-TH");
const pct = (a: number, b: number) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
const clock = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Bangkok" });

type Card = { key: keyof Pick<DashboardStats, "registered" | "checkedIn" | "surveyDone" | "rewardClaimed">; label: string; icon: IconName; grad: string; bar: string; hint: string; pct: number };

/**
 * Dashboard แบบสด: ลงทะเบียน / เข้างาน / ตอบแบบประเมิน / รับรางวัล
 * เลขเปลี่ยนเองโดยไม่ต้องรีเฟรช เลขที่เพิ่มขึ้นจะกระพริบสั้นๆ
 */
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const dayLabel = (d: string) => { const [, m, da] = d.split("-").map(Number); return `วันที่ ${da} ${MONTHS[m - 1]}`; };

/** สรุปรายวัน: เข้าร่วม (เช็คอิน) / ลงทะเบียน แยกกลุ่ม — เฉพาะกลุ่มที่มีลงทะเบียนวันนั้น · มีปุ่มคัดลอกเป็นข้อความ */
function DailySummary({ s }: { s: DashboardStats }) {
  const pd = s.perDay;
  const [copied, setCopied] = useState(false);
  if (!pd) return null;
  const names: [string, string][] = [["none", "ผู้เข้าร่วมทั่วไป"], ...s.groups.map((g) => [g.id, g.label] as [string, string])];
  const days = pd.days.filter((d) => (pd.regByDay[d] ?? 0) > 0);
  const blocks = days.map((d) => ({
    d,
    total: `${n(pd.shownTotal?.[d] ?? 0)} / ${n(pd.regByDay[d] ?? 0)}`,
    rows: names.map(([id, label]) => ({ label, c: pd.groups[id]?.byDay[d] })).filter((r) => (r.c?.registered ?? 0) > 0).map((r) => ({ label: r.label, v: `${n(r.c!.checkedIn)} / ${n(r.c!.registered)}` })),
    assumed: pd.regBasis?.[d]?.assumed ?? 0,
  }));
  const text = blocks.map((b) => `${dayLabel(b.d).replace("วันที่ ", "")} (รวม ${b.total})\n${b.rows.map((r) => `- ${r.label} ${r.v}`).join("\n")}`).join("\n\n");
  const overlap = blocks.some((b) => b.rows.reduce((a, r) => a + Number(r.v.split(" / ")[1].replace(/,/g, "")), 0) !== Number(b.total.split(" / ")[1].replace(/,/g, "")));
  return (
    <section className="card p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[1rem] font-extrabold md:text-lg">สรุปรายวัน <span className="text-[0.8125rem] font-semibold text-muted">เข้าร่วม / ลงทะเบียน</span></h2>
        <button onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">{copied ? "คัดลอกแล้ว ✓" : "คัดลอกเป็นข้อความ"}</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {blocks.map((b) => (
          <div key={b.d} className="rounded-xl border border-line bg-surface-2 p-3.5">
            <p className="text-[0.9375rem] font-extrabold">{dayLabel(b.d).replace("วันที่ ", "")} <span className="font-semibold text-muted">(รวม {b.total})</span></p>
            <ul className="mt-2 space-y-1 text-[0.875rem]">
              {b.rows.map((r) => <li key={r.label} className="flex justify-between gap-3"><span>{r.label}</span><b className="tabular-nums">{r.v}</b></li>)}
            </ul>
            {b.assumed > 0 && <p className="mt-2 text-[0.75rem] leading-snug text-muted">รวมที่ <b>คาดว่า</b>มาวันนี้ (ยังไม่เช็คอินและไม่ระบุวัน) {n(b.assumed)} คน</p>}
          </div>
        ))}
      </div>
      <p className="mt-3 text-[0.75rem] leading-snug text-muted">
        ตัวเลขหน้า = คนที่เช็คอินงาน Open House ในวันนั้น · ตัวเลขหลัง = ลงทะเบียนวันนั้น · ไม่แสดงกลุ่มที่ไม่มีลงทะเบียนวันนั้น (เช่น Roblox วันที่ 12) · ยอด “รวม” นับคนไม่ซ้ำ{overlap ? " (ผลรวมรายกลุ่มอาจมากกว่าเพราะบางคนอยู่หลายกลุ่ม)" : ""}
      </p>
    </section>
  );
}

export default function LiveDashboard({ initial, refreshDigest }: { initial: DashboardStats; refreshDigest: boolean }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [day, setDay] = useState("");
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
    { key: "registered", label: "ลงทะเบียนทั้งหมด", icon: "users", grad: "from-sky-50 to-sky-100/60 border-sky-200 text-sky-800", bar: "#0ea5e9", hint: `สมัครล่วงหน้า ${n(advance)} · Walk-in ${n(s.walkin)}`, pct: 100 },
    { key: "checkedIn", label: "เข้างานแล้ว", icon: "check", grad: "from-emerald-50 to-emerald-100/60 border-emerald-200 text-emerald-800", bar: "#10b981", hint: `${pct(s.checkedIn, s.registered)}% ของผู้ลงทะเบียน · ขาด ${n(Math.max(s.registered - s.checkedIn, 0))}`, pct: pct(s.checkedIn, s.registered) },
    { key: "surveyDone", label: "ตอบแบบประเมินแล้ว", icon: "clipboard", grad: "from-violet-50 to-violet-100/60 border-violet-200 text-violet-800", bar: "#8b5cf6", hint: `${pct(s.surveyDone, s.checkedIn)}% ของผู้เข้างาน`, pct: pct(s.surveyDone, s.checkedIn) },
    { key: "rewardClaimed", label: "รับรางวัลแล้ว", icon: "gift", grad: "from-amber-50 to-orange-100/70 border-amber-200 text-amber-800", bar: "#f59e0b", hint: `${pct(s.rewardClaimed, rewardBase)}% ของผู้ ${s.surveyEnabled ? "ตอบแบบประเมิน" : "เข้างาน"}`, pct: pct(s.rewardClaimed, rewardBase) },
  ];

  return (
    <>
      <div className="flex items-center justify-between gap-3 text-[0.8125rem]">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${online ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
          <span className={`h-2 w-2 rounded-full ${online ? "animate-pulse bg-emerald-500" : "bg-red-500"}`} /> {online ? "Live" : "เชื่อมต่อไม่ได้"}
        </span>
        <span className="text-muted">อัปเดตล่าสุด {clock(s.at)} (อัตโนมัติทุก {POLL_MS / 1000} วินาที)</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 lg:gap-4">
        {cards.map((c) => (
          <div key={c.key} className={`relative min-w-0 overflow-hidden rounded-2xl border bg-gradient-to-br p-3.5 sm:p-4 md:p-5 ${c.grad} ${bump.includes(c.key) ? "stat-flash" : ""}`}>
            <div className="text-[0.8125rem] font-bold leading-tight sm:text-[0.875rem]">{c.label}</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-[2rem] font-extrabold leading-none tabular-nums sm:text-4xl">{n(s[c.key])}</span>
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

      <DailySummary s={s} />

      {s.groups.length > 0 && (() => {
        // วันที่ให้เลือก = เฉพาะวันที่มีการลงทะเบียนหรือเช็คอินจริงอย่างน้อย 1 คน
        const perDay = s.perDay?.groups ?? {};
        const dayOpts = (s.perDay?.days ?? []).filter((d) => Object.values(perDay).some((g) => (g.byDay[d]?.checkedIn ?? 0) > 0 || (g.byDay[d]?.registered ?? 0) > 0));
        const sel = day && dayOpts.includes(day) ? day : "";
        return (
          <section className="card p-4 md:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[1rem] font-extrabold md:text-lg">แยกตามกลุ่ม</h2>
              <select className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[0.8125rem] font-semibold text-ink" value={sel} onChange={(e) => setDay(e.target.value)} aria-label="เลือกวันที่">
                <option value="">ทุกวัน</option>
                {dayOpts.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
              </select>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {(() => {
                const ohChecked = sel ? (s.perDay?.totalByDay?.[sel] ?? 0) : s.checkedIn;
                const ohPct = pct(s.checkedIn, s.registered);
                const part = (gid: string, total: number) => (sel ? (perDay[gid]?.byDay[sel]?.checkedIn ?? 0) : total);
                return (
                  <a href="/participants" className="block overflow-hidden rounded-xl border border-line bg-surface-2 p-3 hover:border-brand">
                    <div className="flex items-center gap-2 text-[0.9375rem] font-bold"><i className="h-3 w-3 shrink-0 rounded-full bg-emerald-500" /><span className="truncate">งาน Open House</span></div>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tabular-nums">{n(ohChecked)}</span>
                      <span className="text-[0.8125rem] text-muted">{sel ? `คน เช็คอิน${dayLabel(sel)}` : `/ ${n(s.registered)} คน เข้างานแล้ว (${ohPct}%)`}</span>
                    </div>
                    {!sel && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-emerald-500 transition-all duration-700" style={{ width: `${Math.max(ohPct, ohPct ? 3 : 0)}%` }} /></div>}
                    <p className="mt-1.5 text-[0.75rem] leading-snug text-muted">
                      {sel ? `ลงทะเบียนมาวัน${dayLabel(sel).replace("วันที่ ", "ที่ ")} ${n(s.perDay?.regByDay?.[sel] ?? 0)} คน` : `ลงทะเบียนแยกวัน: ${(s.perDay?.days ?? []).filter((d) => (s.perDay?.regByDay?.[d] ?? 0) > 0).map((d) => `${dayLabel(d)} ${n(s.perDay.regByDay[d])}`).join(" · ") || "—"}${(s.perDay?.regUnknown ?? 0) > 0 ? ` · ไม่ทราบวัน ${n(s.perDay.regUnknown)}` : ""} คน`}
                    </p>
                    {(() => {
                      const days = sel ? [sel] : (s.perDay?.days ?? []);
                      const sum = (k: "form" | "checkin" | "group" | "assumed") => days.reduce((a, d) => a + (s.perDay?.regBasis?.[d]?.[k] ?? 0), 0);
                      const parts = [[`ระบุไว้ในข้อมูล`, sum("form")], [`อนุมานจากวันที่เช็คอิน`, sum("checkin")], [`ตามวันแข่งขันของกลุ่ม`, sum("group")], [`คาดว่ามาวันถัดไป (ยังไม่เช็คอิน)`, sum("assumed")]].filter(([, v]) => (v as number) > 0);
                      return parts.length ? <p className="mt-0.5 text-[0.6875rem] leading-snug text-muted">ที่มาของวันลงทะเบียน: {parts.map(([k, v]) => `${k} ${n(v as number)}`).join(" · ")}</p> : null;
                    })()}
                    <p className="mt-1 text-[0.75rem] leading-snug text-muted">
                      ผู้เข้าร่วมทั่วไป {n(part("none", s.general.checkedIn))}{s.groups.map((g) => ` · ${g.label} ${n(part(g.id, g.checkedIn))}`).join("")}
                    </p>
                  </a>
                );
              })()}
              {s.groups.map((g) => {
                const ck = s.perDay?.groupCk?.[g.id] ?? {};
                const nGroup = sel ? (ck[sel] ?? 0) : Object.values(ck).reduce((a, b) => a + b, 0);
                const p = pct(nGroup, g.members);
                const oh = sel ? (perDay[g.id]?.byDay[sel]?.checkedIn ?? 0) : g.checkedIn;
                return (
                  <a key={g.id} href={`/participants?group=${g.id}`} className="block overflow-hidden rounded-xl border border-line bg-surface-2 p-3 hover:border-brand">
                    <div className="flex items-center gap-2 text-[0.9375rem] font-bold"><i className="h-3 w-3 shrink-0 rounded-full" style={{ background: g.color }} /><span className="truncate">งานกลุ่ม {g.label}</span></div>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold tabular-nums">{n(nGroup)}</span>
                      <span className="text-[0.8125rem] text-muted">/ {n(g.members)} คน เช็คอินงานกลุ่ม{sel ? ` (${dayLabel(sel)})` : ` (${p}%)`}</span>
                    </div>
                    {!sel && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(p, p ? 3 : 0)}%`, background: g.color }} /></div>}
                    <p className="mt-1.5 text-[0.75rem] leading-snug text-muted">สมาชิกกลุ่มนี้ที่มางาน Open House: {n(oh)} คน</p>
                  </a>
                );
              })}
            </div>
          </section>
        );
      })()}
    </>
  );
}
