"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { Mark, TypeHint } from "@/components/Mark";
import { isHead, type Answers, type Question, type Survey } from "@/lib/survey";
import { notify } from "@/lib/toast";

/** แบบประเมินฝั่งผู้ใช้: ให้ดาว / เลือกข้อเดียว / เลือกหลายข้อ / ข้อความ */
export default function SurveyForm({ survey, preview = false }: { survey: Survey; preview?: boolean }) {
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
    setBusy(true); setErr("");
    const r = await fetch("/api/survey/submit", { method: "POST", body: JSON.stringify({ answers: a }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 409) { setErr(j.error ? t(j.error) : t("ส่งไม่สำเร็จ กรุณาลองใหม่")); notify("error", t("ส่งแบบประเมินไม่สำเร็จ"), j.error ? t(j.error) : t("กรุณาลองใหม่")); setBusy(false); return; }
    if (r.status === 409) notify("info", t("คุณส่งแบบประเมินไปแล้ว"));
    else notify("success", t("ส่งแบบประเมินเรียบร้อย"), t("ขอบคุณที่ร่วมตอบแบบประเมิน"));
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

  const chip = (on: boolean) =>
    `flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[0.9375rem] transition-colors ${on ? "border-brand bg-orange-50 font-semibold text-brand" : "border-line bg-surface"}`;

  return (
    <form onSubmit={submit} className="survey-light space-y-3 rounded-2xl bg-brand-soft p-3 md:p-5">
      <div className="card p-4">
        <ol className="flex items-center" aria-label={t("ขั้นที่ {n} จาก {m}", { n: step + 1, m: steps.length })}>
          {steps.map((st, k) => {
            const done = k < step || (k < reached && k !== step);
            const on = k === step;
            const canGo = k <= reached || preview;
            return (
              <li key={k} className={`flex items-center ${k < steps.length - 1 ? "flex-1" : ""}`}>
                <button
                  type="button" disabled={!canGo} onClick={() => go(k)} aria-current={on ? "step" : undefined} aria-label={st.title ?? String(k + 1)}
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 text-[1rem] font-extrabold transition-colors ${
                    on ? "border-[#ff7a00] bg-gradient-to-br from-[#ff7a00] to-[#ff5500] text-white shadow-[0_0_0_4px_rgba(255,122,0,.18)]"
                    : done ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-slate-300 bg-white text-slate-400"} ${canGo && !on ? "cursor-pointer hover:brightness-95" : ""}`}
                >
                  {done && !on ? "✓" : k + 1}
                </button>
                {k < steps.length - 1 && <span className={`mx-1.5 h-1 flex-1 rounded-full ${k < step ? "bg-emerald-500" : "bg-slate-200"}`} />}
              </li>
            );
          })}
        </ol>
        <div className="mt-4 flex items-baseline justify-between gap-3">
          {cur.title ? <h2 className="min-w-0 text-[1.125rem] font-extrabold leading-snug text-brand">{cur.title}</h2> : <span />}
          <span className="shrink-0 text-[0.8125rem] font-bold text-muted">{step + 1}/{steps.length}</span>
        </div>
      </div>
      {blocks.map((b, bi) => (
        <div key={`${step}-${bi}`} className="space-y-3">
          {b.group ? (
            <section className="card divide-y divide-line p-0">
              {b.group.map(({ q, i }) => (
                <div key={q.id}>
                  {q.group && (i === 0 || survey.questions[i - 1].group !== q.group || survey.questions[i - 1].section !== q.section) && (
                    <p className="bg-surface-2 px-4 py-2 text-[0.8125rem] font-bold uppercase tracking-wide text-muted">{q.group}</p>
                  )}
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <p className="min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug">{q.label}{q.required && <span className="text-red-500"> *</span>}</p>
                  <div className="flex shrink-0 gap-0.5" role="radiogroup" aria-label={q.label}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n} type="button" role="radio" aria-checked={a[q.id] === n} aria-label={t("{n} ดาว", { n })}
                        onClick={() => set(q.id, n)}
                        className={`px-0.5 text-[1.75rem] leading-none transition-transform active:scale-90 ${Number(a[q.id] ?? 0) >= n ? "text-amber-400" : "text-slate-300"}`}
                      >★</button>
                    ))}
                  </div>
                </div>
                </div>
              ))}
            </section>
          ) : (
            (() => { const q = b.q!; const i = b.i; return (
        <section className="card p-4">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <p className="min-w-0 font-semibold leading-snug">{i + 1}. {q.label}{q.required && <span className="text-red-500"> *</span>}</p>
            <TypeHint type={q.type} />
          </div>

          {q.type === "rating" && (
            <div className="mt-3 flex justify-between gap-1" role="radiogroup" aria-label={q.label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n} type="button" role="radio" aria-checked={a[q.id] === n} aria-label={t("{n} ดาว", { n })}
                  onClick={() => set(q.id, n)}
                  className={`flex-1 rounded-xl py-2 text-4xl leading-none transition-transform active:scale-90 ${Number(a[q.id] ?? 0) >= n ? "text-amber-400" : "text-slate-300"}`}
                >
                  ★
                </button>
              ))}
            </div>
          )}

          {q.type === "single" && (
            <div className="mt-3 space-y-2">
              {(q.options ?? []).map((o) => isHead(o) ? <p key={o} className="px-1 pt-2 text-[0.8125rem] font-bold uppercase tracking-wide text-muted">{o.slice(3)}</p> : (
                <button key={o} type="button" onClick={() => set(q.id, o)} className={chip(a[q.id] === o)}>
                  <Mark kind="single" checked={a[q.id] === o} />
                  {o}
                </button>
              ))}
            </div>
          )}

          {q.type === "multi" && (
            <div className="mt-3 space-y-2">
              {(q.options ?? []).map((o) => {
                if (isHead(o)) return <p key={o} className="px-1 pt-2 text-[0.8125rem] font-bold uppercase tracking-wide text-muted">{o.slice(3)}</p>;
                const on = ((a[q.id] as string[] | undefined) ?? []).includes(o);
                return (
                  <button key={o} type="button" onClick={() => toggle(q.id, o)} className={chip(on)}>
                    <Mark kind="multi" checked={on} />
                    {o}
                  </button>
                );
              })}
            </div>
          )}

          {q.type === "text" && (
            <textarea
              className="field mt-3 !h-28 py-3" maxLength={1000} placeholder={t("พิมพ์คำตอบ")}
              value={(a[q.id] as string | undefined) ?? ""} onChange={(e) => set(q.id, e.target.value)}
            />
          )}
        </section>
            ); })()
          )}
        </div>
      ))}

      {err && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-[0.875rem] font-semibold text-red-600">{err}</p>}
      <div className="flex gap-3">
        {step > 0 && <button type="button" onClick={() => go(step - 1)} className="btn btn-ghost !w-auto px-5">← {t("ย้อนกลับ")}</button>}
        {lastStep ? (
          <button className="btn flex-1" disabled={busy || preview}>{preview ? t("ส่งแบบประเมินและรับตั๋วรางวัล (ตัวอย่าง)") : busy ? t("กำลังส่ง...") : t("ส่งและรับตั๋วรางวัล")}</button>
        ) : (
          <button type="button" onClick={next} className="btn flex-1">{t("ถัดไป")} →</button>
        )}
      </div>
    </form>
  );
}
