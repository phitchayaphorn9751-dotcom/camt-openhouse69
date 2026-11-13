"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { isHead, type Answers, type Question, type Survey } from "@/lib/survey";
import { confirmDialog, notify } from "@/lib/toast";

/** แบบประเมินฝั่งผู้ใช้: ให้ดาว / เลือกข้อเดียว / เลือกหลายข้อ / ข้อความ */
export default function SurveyForm({ survey, preview = false, submitFn, onDone }: { survey: Survey; preview?: boolean; submitFn?: (a: Answers) => Promise<{ ok: boolean; status: number; error?: string }>; onDone?: () => void }) {
  const router = useRouter();
  const { t } = useLang();
  const [a, setA] = useState<Answers>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const set = (id: string, v: Answers[string]) => setA((prev) => ({ ...prev, [id]: v }));
  const toggle = (id: string, opt: string) =>
    setA((prev) => {
      const cur = (prev[id] as string[] | undefined) ?? [];
      return { ...prev, [id]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] };
    });

  const isEmpty = (q: Question) => {
    const v = a[q.id];
    return v == null || v === "" || (Array.isArray(v) && v.length === 0);
  };

  // แบ่งเป็นขั้น: ข้อที่ต่อกันและอยู่ส่วน (section) เดียวกันรวมเป็น 1 ขั้น
  const steps: { title?: string; items: { q: Question; i: number }[] }[] = [];
  survey.questions.forEach((q, i) => {
    const last = steps[steps.length - 1];
    if (last && last.title === q.section) last.items.push({ q, i });
    else steps.push({ title: q.section, items: [{ q, i }] });
  });
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const cur = steps[Math.min(step, steps.length - 1)];
  const lastStep = step >= steps.length - 1;

  function top() { if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); }
  function go(n: number) { setErr(""); setStep(n); setReached((r) => Math.max(r, n)); top(); }
  function missingIn(items: { q: Question }[]) { return items.find(({ q }) => q.required && isEmpty(q))?.q; }

  function next() {
    const m = preview ? undefined : missingIn(cur.items);
    if (m) { setErr(t("กรุณาตอบข้อ “{q}”", { q: m.label })); return; }
    go(step + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) return;
    if (!lastStep) { next(); return; }
    const missing = survey.questions.find((q) => q.required && isEmpty(q));
    if (missing) {
      const at = steps.findIndex((st) => st.items.some((x) => x.q.id === missing.id));
      if (at >= 0 && at !== step) setStep(at);
      setErr(t("กรุณาตอบข้อ “{q}”", { q: missing.label })); return;
    }
    if (!(await confirmDialog(t("ยืนยันส่งแบบประเมิน?"), t("ส่งแล้วจะแก้ไขคำตอบไม่ได้"), { okLabel: t("ส่งเลย") }))) return;
    setBusy(true); setErr("");
    // ส่งแทนผู้เข้าร่วม (เจ้าหน้าที่ช่วยทำ) ใช้ submitFn แทนการเรียก API ของผู้ใช้
    const r = submitFn ? await submitFn(a).then((x) => ({ ok: x.ok, status: x.status, json: async () => ({ error: x.error }) })) : await fetch("/api/survey/submit", { method: "POST", body: JSON.stringify({ answers: a }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 409) { setErr(j.error ? t(j.error) : t("ส่งไม่สำเร็จ กรุณาลองใหม่")); notify("error", t("ส่งแบบประเมินไม่สำเร็จ"), j.error ? t(j.error) : t("กรุณาลองใหม่")); setBusy(false); return; }
    if (r.status === 409) notify("info", t("คุณส่งแบบประเมินไปแล้ว"));
    else notify("success", t("ส่งแบบประเมินเรียบร้อย"), t("ขอบคุณที่ร่วมตอบแบบประเมิน"));
    if (onDone) { onDone(); return; }
    router.replace("/my");
    router.refresh();
  }

  // ภายในขั้นเดียว: รวมข้อให้ดาวที่ต่อกันเป็นการ์ดเดียว
  const blocks: { i: number; q?: Question; group?: { q: Question; i: number }[] }[] = [];
  cur.items.forEach(({ q, i }) => {
    const last = blocks[blocks.length - 1];
    if (q.type === "rating" && q.section) {
      if (last?.group) last.group.push({ q, i });
      else blocks.push({ i, group: [{ q, i }] });
    } else blocks.push({ i, q });
  });

  const DOTS = ["#ff5e00", "#22d3ee", "#e879f9", "#a3e635"];
  const split = (label: string) => { const k = label.indexOf(" — "); return k < 0 ? [label, ""] : [label.slice(0, k), label.slice(k + 3)]; };
  const Name = ({ label, strong = true, req = false }: { label: string; strong?: boolean; req?: boolean }) => {
    const [n, d] = split(label);
    return (
      <span className="min-w-0 text-left">
        <span className={`block text-[0.9375rem] leading-snug sv-ink ${strong ? "font-semibold" : ""}`}>{n}{req && <span className="text-orange-500"> *</span>}</span>
        {d && <span className="mt-0.5 block text-[0.75rem] leading-snug sv-mute">{d}</span>}
      </span>
    );
  };
  const Group = ({ k, children }: { k: number; children: React.ReactNode }) => (
    <p className="flex items-center gap-2 pt-1 text-[0.75rem] font-semibold uppercase tracking-wider sv-mute">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: DOTS[k % DOTS.length] }} />{children}
    </p>
  );
  const Req = ({ q }: { q: Question }) => q.required ? <span className="text-orange-400"> *</span> : null;
  const percent = Math.round(((step + 1) / steps.length) * 100);

  return (
    <form onSubmit={submit} className="sv-card rounded-3xl p-5 md:p-8 sv-ink">
      <div className="mb-6">
        <div className="mb-2.5 flex items-center justify-between text-xs font-medium">
          <span className="font-semibold tracking-wide text-orange-400">{t("ขั้นที่ {n} จาก {m}", { n: step + 1, m: steps.length })}</span>
          <span className="sv-mute">{percent}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full sv-track p-0.5" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300" style={{ width: `${percent}%` }} />
        </div>
        <ol className="mt-4 flex items-center">
          {steps.map((st, k) => (
            <li key={k} className={`flex items-center ${k < steps.length - 1 ? "flex-1" : ""}`}>
              <button
                type="button" disabled={k > reached && !preview} onClick={() => go(k)} aria-label={st.title ?? String(k + 1)} aria-current={k === step ? "step" : undefined}
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 text-[1rem] font-extrabold transition ${
                  k === step ? "border-orange-500 bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-[0_0_14px_rgba(255,94,0,.55)]"
                  : k < step ? "border-emerald-500 bg-emerald-500 text-white"
                  : "sv-dot-off"} disabled:cursor-not-allowed`}
              >{k < step ? "✓" : k + 1}</button>
              {k < steps.length - 1 && <span className={`mx-2 h-0.5 flex-1 rounded-full ${k < step ? "bg-emerald-500" : "sv-line-off"}`} />}
            </li>
          ))}
        </ol>
      </div>

      {cur.title && (
        <div className="mb-6">
          <h2 className="text-lg font-bold leading-snug sv-ink md:text-xl"><span className="mr-2 text-[0.8125rem] font-bold uppercase tracking-widest text-orange-500">STEP {step + 1}</span>{cur.title}</h2>
        </div>
      )}

      <div className="space-y-6">
        {blocks.map((b, bi) => (
          <div key={`${step}-${bi}`}>
            {b.group ? (
              <div className="space-y-2.5">
                {b.group.map(({ q, i }) => (
                  <div key={q.id} className="space-y-2.5">
                    {q.group && (i === 0 || survey.questions[i - 1].group !== q.group || survey.questions[i - 1].section !== q.section) && (
                      <Group k={[...new Set(b.group!.map((x) => x.q.group))].indexOf(q.group)}>{q.group}</Group>
                    )}
                    <div className="sv-item flex flex-col gap-2 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                      <p className="min-w-0 flex-1"><Name label={q.label} req={q.required} /></p>
                      <div className="flex w-full shrink-0 justify-between gap-0.5 sm:w-auto sm:justify-start" role="radiogroup" aria-label={q.label}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n} type="button" role="radio" aria-checked={a[q.id] === n} aria-label={t("{n} ดาว", { n })} onClick={() => set(q.id, n)}
                            className={`px-0.5 text-[1.75rem] leading-none transition active:scale-90 ${Number(a[q.id] ?? 0) >= n ? "text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,.6)]" : "sv-star-off"}`}
                          >★</button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (() => { const q = b.q!; const i = b.i; let gk = -1; return (
              <section className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-semibold leading-snug sv-ink">{i + 1}. {q.label}<Req q={q} /></p>
                  {(q.type === "single" || q.type === "multi") && (
                    <span className="shrink-0 whitespace-nowrap rounded-full sv-pill px-2.5 py-1 text-[0.75rem] sv-mute">
                      {q.type === "single" ? t("เลือกได้ 1 ข้อ") : t("เลือกได้หลายข้อ")}
                    </span>
                  )}
                  {q.type === "rating" && <span className="shrink-0 whitespace-nowrap text-[0.75rem] sv-mute">{t("ให้คะแนน 1–5 ดาว")}</span>}
                </div>

                {q.type === "rating" && (
                  <div className="sv-item flex justify-between gap-1 rounded-2xl p-2" role="radiogroup" aria-label={q.label}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={a[q.id] === n} aria-label={t("{n} ดาว", { n })} onClick={() => set(q.id, n)}
                        className={`flex-1 py-1.5 text-4xl leading-none transition active:scale-90 ${Number(a[q.id] ?? 0) >= n ? "text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,.6)]" : "sv-star-off"}`}>★</button>
                    ))}
                  </div>
                )}

                {(q.type === "single" || q.type === "multi") && (q.options ?? []).map((o) => {
                  if (isHead(o)) { gk++; return <Group key={o} k={gk}>{o.slice(3)}</Group>; }
                  const on = q.type === "single" ? a[q.id] === o : ((a[q.id] as string[] | undefined) ?? []).includes(o);
                  return (
                    <button key={o} type="button" onClick={() => (q.type === "single" ? set(q.id, o) : toggle(q.id, o))}
                      className={`sv-item flex w-full items-center gap-3 rounded-2xl p-3.5 ${on ? "on" : ""}`} aria-pressed={on}>
                      <span className={`sv-mark ${q.type === "multi" ? "sv-check" : "sv-radio"} ${on ? "on" : ""}`} aria-hidden>{on && q.type === "multi" ? "✓" : ""}</span>
                      <Name label={o} />
                    </button>
                  );
                })}

                {q.type === "text" && (
                  <textarea
                    className="sv-input h-28 w-full rounded-xl px-4 py-3 text-sm" maxLength={1000} placeholder={t("พิมพ์คำตอบ")}
                    value={(a[q.id] as string | undefined) ?? ""} onChange={(e) => set(q.id, e.target.value)}
                  />
                )}
              </section>
            ); })()}
          </div>
        ))}
      </div>

      {err && <p className="mt-5 rounded-xl sv-err px-4 py-3 text-center text-[0.875rem] font-semibold">{err}</p>}
      <div className="mt-6 space-y-3">
        {lastStep ? (
          <button className="sv-btn flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white md:text-base" disabled={busy || preview}>
            {preview ? t("ส่งแบบประเมินและรับตั๋วรางวัล (ตัวอย่าง)") : busy ? t("กำลังส่ง...") : t("ส่งและรับตั๋วรางวัล")}
          </button>
        ) : (
          <button type="button" onClick={next} className="sv-btn flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white md:text-base">
            <span>{t("ถัดไป")}</span><span aria-hidden>→</span>
          </button>
        )}
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} className="flex w-full items-center justify-center gap-1.5 rounded-2xl sv-back py-3 text-xs font-medium transition md:text-sm">
            <span aria-hidden>←</span><span>{t("ย้อนกลับ")}</span>
          </button>
        )}
      </div>
    </form>
  );
}
