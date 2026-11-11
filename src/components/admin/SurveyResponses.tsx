"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/components/Mark";
import FeedbackDigest from "@/components/admin/FeedbackDigest";
import type { Question, Survey } from "@/lib/survey";
import { confirmDialog, notify } from "@/lib/toast";

export type Resp = { id: string; name: string; school: string | null; at: string; answers: Record<string, unknown> };

const COLORS = ["#ff7a00", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#64748b", "#ef4444", "#84cc16"];
const ORANGE = "#ff7a00";
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const present = (v: unknown) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
const pctOf = (c: number, t: number) => (t ? Math.round((c / t) * 100) : 0);

/** หน้าคำตอบแบบ Google Form: สรุป / คำถาม / รายบุคคล */
export default function SurveyResponses({ survey, rows }: { survey: Survey; rows: Resp[] }) {
  const router = useRouter();
  const [view, setView] = useState<"sum" | "q" | "p">("sum");
  const n = rows.length;
  const qs = survey.questions;

  async function removeAnswers(target: { id: string } | { all: true }, title: string) {
    if (!(await confirmDialog(title, "ลบแล้วกู้คืนไม่ได้ และผู้ตอบต้องทำแบบประเมินใหม่เพื่อรับสิทธิ์ลุ้นรางวัล (แนะนำให้ Export CSV เก็บไว้ก่อน)", { okLabel: "ลบ", danger: true }))) return;
    const r = await fetch("/api/admin/survey/responses", { method: "DELETE", body: JSON.stringify(target) });
    if (r.ok) { notify("success", "ลบคำตอบแล้ว"); router.refresh(); } else notify("error", "ลบไม่สำเร็จ", "กรุณาลองใหม่");
  }

  return (
    <div className="space-y-3">
      {/* การ์ดหัว: จำนวนคำตอบ + แท็บย่อย */}
      <section className="rounded-[10px] bg-surface shadow-[0_1px_3px_rgba(30,42,68,.12),0_1px_2px_rgba(30,42,68,.08)]">
        <div className="px-5 pb-3 pt-5 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">{n.toLocaleString("th-TH")} คำตอบ</h2>
            <div className="flex flex-wrap gap-2">
              <a href="/api/admin/survey/export" className="inline-flex h-10 items-center rounded-[10px] border border-line bg-surface px-3.5 text-[0.875rem] font-semibold hover:bg-page">⬇ Export CSV</a>
              {n > 0 && (
                <button onClick={() => removeAnswers({ all: true }, `ลบคำตอบทั้งหมด ${n} รายการ?`)} className="inline-flex h-10 items-center rounded-[10px] border border-red-200 bg-red-50 px-3.5 text-[0.875rem] font-semibold text-red-600 hover:bg-red-100">ลบคำตอบทั้งหมด</button>
              )}
            </div>
          </div>
        </div>
        <div className="flex justify-center gap-2 border-t border-line px-3">
          {([["sum", "สรุป"], ["q", "คำถาม"], ["p", "รายบุคคล"]] as const).map(([k, label]) => (
            <button
              key={k} onClick={() => setView(k)}
              className={`relative px-5 py-3 text-[0.9375rem] font-bold ${view === k ? "text-brand after:absolute after:inset-x-2 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-brand" : "text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {n === 0 ? (
        <section className="rounded-[10px] bg-surface px-6 py-14 text-center shadow-[0_1px_3px_rgba(30,42,68,.12)]">
          <p className="text-lg font-bold">ยังไม่มีคำตอบ</p>
          <p className="mt-1 text-[0.875rem] text-muted">เมื่อมีผู้เช็คอินแล้วทำแบบประเมิน คำตอบจะแสดงที่นี่</p>
        </section>
      ) : qs.length === 0 ? (
        <p className="py-8 text-center text-muted">ยังไม่มีคำถามในแบบประเมิน</p>
      ) : view === "sum" ? (
        qs.map((q, i) => <SummaryCard key={q.id} q={q} i={i} rows={rows} />)
      ) : view === "q" ? (
        <ByQuestion qs={qs} rows={rows} />
      ) : (
        <ByPerson qs={qs} rows={rows} onDelete={(r) => removeAnswers({ id: r.id }, `ลบคำตอบของ ${r.name}?`)} />
      )}
    </div>
  );
}

/* ---------------- การ์ดสรุปของแต่ละข้อ ---------------- */
const card = "rounded-[10px] bg-surface p-5 shadow-[0_1px_3px_rgba(30,42,68,.12),0_1px_2px_rgba(30,42,68,.08)] md:p-6";

function SummaryCard({ q, i, rows, big }: { q: Question; i: number; rows: Resp[]; big?: boolean }) {
  const vals = rows.map((r) => r.answers[q.id]).filter(present);
  return (
    <section className={card}>
      <h3 className={`${big ? "text-xl" : "text-[1.0625rem]"} font-bold leading-snug`}>{i + 1}. {q.label}</h3>
      <p className="mt-0.5 text-[0.8125rem] text-muted">{vals.length} คำตอบ</p>
      <div className="mt-4">
        {q.type === "rating" && <RatingChart vals={vals.map(Number)} />}
        {q.type === "single" && <Donut q={q} vals={vals as string[]} />}
        {q.type === "multi" && <HBars q={q} vals={vals as string[][]} />}
        {q.type === "text" && <TextList items={vals.map(String)} />}
        {vals.length === 0 && <p className="text-[0.875rem] text-muted">ยังไม่มีคำตอบข้อนี้</p>}
      </div>
    </section>
  );
}

/** ดาว: แท่งแนวตั้ง 1–5 พร้อมค่าเฉลี่ย */
function RatingChart({ vals }: { vals: number[] }) {
  if (vals.length === 0) return null;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const counts = [1, 2, 3, 4, 5].map((s) => vals.filter((v) => v === s).length);
  const max = Math.max(...counts, 1);
  return (
    <div>
      <p className="mb-3 text-[0.875rem]">ค่าเฉลี่ย <b className="text-xl" style={{ color: ORANGE }}>{avg.toFixed(2)}</b> <span className="text-muted">/ 5</span></p>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-around", gap: 12, height: 170, padding: "0 4px" }}>
        {counts.map((c, k) => (
          <div key={k} style={{ flex: 1, maxWidth: 70, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
            <span className="mb-1 text-[0.8125rem] text-muted">{c}</span>
            <div style={{ width: "100%", height: `${Math.max((c / max) * 120, c ? 4 : 0)}px`, background: ORANGE, borderRadius: "4px 4px 0 0", opacity: c ? 1 : 0.15 }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-around", gap: 12, borderTop: "1px solid #dadce0", paddingTop: 6, padding: "6px 4px 0" }}>
        {[1, 2, 3, 4, 5].map((s) => <span key={s} style={{ flex: 1, maxWidth: 70, textAlign: "center", fontSize: 13, color: "#64708a" }}>{s} ★</span>)}
      </div>
    </div>
  );
}

/** เลือกข้อเดียว: แผนภูมิวงกลมพร้อมคำอธิบาย */
function Donut({ q, vals }: { q: Question; vals: string[] }) {
  const opts = (q.options ?? []).filter((o) => !o.startsWith("## "));
  const counts = opts.map((o) => vals.filter((v) => v === o).length);
  const total = counts.reduce((a, b) => a + b, 0);
  let acc = 0;
  const stops = counts.map((c, k) => {
    const from = (acc / (total || 1)) * 360;
    acc += c;
    const to = (acc / (total || 1)) * 360;
    return `${COLORS[k % COLORS.length]} ${from}deg ${to}deg`;
  });
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
      <div
        aria-hidden
        style={{ width: 180, height: 180, borderRadius: "50%", flexShrink: 0, background: total ? `conic-gradient(${stops.join(",")})` : "#eef1f6" }}
      />
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8, fontSize: 14 }}>
        {opts.map((o, k) => (
          <li key={o} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, background: COLORS[k % COLORS.length], flexShrink: 0 }} />
            <span>{o}</span>
            <span style={{ color: "#64708a" }}>{counts[k]} ({pctOf(counts[k], total)}%)</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** เลือกหลายข้อ: แท่งแนวนอน */
function HBars({ q, vals }: { q: Question; vals: string[][] }) {
  const opts = (q.options ?? []).filter((o) => !o.startsWith("## "));
  const counts = opts.map((o) => vals.filter((v) => v.includes(o)).length);
  const max = Math.max(...counts, 1);
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {opts.map((o, k) => (
        <div key={o} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14 }}>
            <span>{o}</span>
            <span style={{ color: "#64708a", whiteSpace: "nowrap" }}>{counts[k]} ({pctOf(counts[k], vals.length)}%)</span>
          </div>
          <div style={{ height: 14, background: "#eef1f6", borderRadius: 3, overflow: "hidden" }}>
            <div style={{ width: `${(counts[k] / max) * 100}%`, height: "100%", background: COLORS[1] }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** ข้อความ: รายการคำตอบในกล่องเทา */
function TextList({ items, names }: { items: string[]; names?: string[] }) {
  return (
    <>
    {items.length >= 3 && <div className="mb-4 rounded-xl border border-line p-3 md:p-4"><p className="mb-2 text-[0.8125rem] font-bold text-brand">สรุปประเด็นที่คนพูดถึง</p><FeedbackDigest texts={items} max={8} /></div>}
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8, maxHeight: 360, overflowY: "auto" }}>
      {items.map((t, k) => (
        <li key={k} style={{ background: "#f4f6fa", borderRadius: 6, padding: "10px 14px", fontSize: 14, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {names?.[k] && <div style={{ fontSize: 12, color: "#64708a", marginBottom: 2 }}>{names[k]}</div>}
          {t}
        </li>
      ))}
    </ul>
    </>
  );
}

/* ---------------- แท็บ "คำถาม" ---------------- */
function Nav({ i, total, set, children }: { i: number; total: number; set: (n: number) => void; children?: React.ReactNode }) {
  const b = "grid h-10 w-10 place-items-center rounded-full text-xl text-muted enabled:hover:bg-page disabled:opacity-30";
  return (
    <section className={`${card} flex flex-wrap items-center gap-3 !p-3 md:!px-5`}>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex items-center gap-1">
        <button className={b} disabled={i === 0} onClick={() => set(i - 1)} aria-label="ก่อนหน้า">‹</button>
        <span className="min-w-20 text-center text-[0.875rem] text-muted">{i + 1} จาก {total}</span>
        <button className={b} disabled={i >= total - 1} onClick={() => set(i + 1)} aria-label="ถัดไป">›</button>
      </div>
    </section>
  );
}

function ByQuestion({ qs, rows }: { qs: Question[]; rows: Resp[] }) {
  const [i, setI] = useState(0);
  const q = qs[Math.min(i, qs.length - 1)];
  const list = useMemo(() => rows.filter((r) => present(r.answers[q.id])), [rows, q]);
  return (
    <>
      <Nav i={i} total={qs.length} set={setI}>
        <select className="field !h-10 max-w-md !text-[0.875rem]" value={i} onChange={(e) => setI(Number(e.target.value))} aria-label="เลือกคำถาม">
          {qs.map((x, k) => <option key={x.id} value={k}>{k + 1}. {x.label}</option>)}
        </select>
      </Nav>
      <SummaryCard q={q} i={i} rows={rows} big />
      {q.type !== "text" && list.length > 0 && (
        <section className={card}>
          <h3 className="mb-3 text-[0.9375rem] font-bold">คำตอบรายคน ({list.length})</h3>
          <ul className="divide-y divide-line">
            {list.map((r, k) => {
              const v = r.answers[q.id];
              return (
                <li key={k} className="flex items-start justify-between gap-4 py-2.5 text-[0.875rem]">
                  <span className="min-w-0"><span className="font-semibold">{r.name}</span> <span className="text-muted">{r.school ? `· ${r.school}` : ""}</span></span>
                  <span className="shrink-0 text-right">{q.type === "rating" ? "★".repeat(Number(v)) + "☆".repeat(5 - Number(v)) : Array.isArray(v) ? v.join(", ") : String(v)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {q.type === "text" && list.length > 0 && (
        <section className={card}>
          <TextList items={list.map((r) => String(r.answers[q.id]))} names={list.map((r) => `${r.name}${r.school ? ` · ${r.school}` : ""}`)} />
        </section>
      )}
    </>
  );
}

/* ---------------- แท็บ "รายบุคคล" ---------------- */
function ByPerson({ qs, rows, onDelete }: { qs: Question[]; rows: Resp[]; onDelete: (r: Resp) => void }) {
  const [i, setI] = useState(0);
  const r = rows[Math.min(i, rows.length - 1)];
  return (
    <>
      <Nav i={i} total={rows.length} set={setI}>
        <select className="field !h-10 max-w-md !text-[0.875rem]" value={i} onChange={(e) => setI(Number(e.target.value))} aria-label="เลือกผู้ตอบ">
          {rows.map((x, k) => <option key={k} value={k}>{k + 1}. {x.name}</option>)}
        </select>
      </Nav>
      <section className={card}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xl font-bold">{r.name}</h3>
            <p className="mt-0.5 text-[0.8125rem] text-muted">{[r.school, `ตอบเมื่อ ${fmt(r.at)}`].filter(Boolean).join(" · ")}</p>
          </div>
          <button onClick={() => onDelete(r)} className="shrink-0 rounded-[10px] border border-red-200 bg-red-50 px-3 py-1.5 text-[0.8125rem] font-semibold text-red-600 hover:bg-red-100">ลบคำตอบนี้</button>
        </div>
      </section>
      {qs.map((q, k) => {
        const v = r.answers[q.id];
        return (
          <section key={q.id} className={card}>
            <h3 className="text-[1rem] font-bold leading-snug">{k + 1}. {q.label}</h3>
            <div className="mt-3 text-[0.875rem]">
              {!present(v) ? <p className="text-muted">ไม่ได้ตอบ</p> : q.type === "rating" ? (
                <div style={{ fontSize: 28, letterSpacing: 2 }}>
                  {[1, 2, 3, 4, 5].map((s) => <span key={s} style={{ color: s <= Number(v) ? "#fbbf24" : "#d5dbe6" }}>★</span>)}
                </div>
              ) : q.type === "text" ? (
                <p style={{ background: "#f4f6fa", borderRadius: 6, padding: "10px 14px", whiteSpace: "pre-wrap" }}>{String(v)}</p>
              ) : (
                <div className="space-y-2">
                  {(q.options ?? []).filter((o) => !o.startsWith("## ")).map((o) => {
                    const on = Array.isArray(v) ? v.includes(o) : v === o;
                    return (
                      <div key={o} className="flex items-center gap-3" style={{ opacity: on ? 1 : 0.55 }}>
                        <Mark kind={q.type === "multi" ? "multi" : "single"} checked={on} />
                        <span style={{ fontWeight: on ? 700 : 400 }}>{o}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
