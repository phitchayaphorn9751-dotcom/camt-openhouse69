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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preview) return;
    const missing = survey.questions.find((q) => {
      const v = a[q.id];
      return q.required && (v == null || v === "" || (Array.isArray(v) && v.length === 0));
    });
    if (missing) { setErr(t("กรุณาตอบข้อ “{q}”", { q: missing.label })); return; }
    setBusy(true); setErr("");
    const r = await fetch("/api/survey/submit", { method: "POST", body: JSON.stringify({ answers: a }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 409) { setErr(j.error ? t(j.error) : t("ส่งไม่สำเร็จ กรุณาลองใหม่")); notify("error", t("ส่งแบบประเมินไม่สำเร็จ"), j.error ? t(j.error) : t("กรุณาลองใหม่")); setBusy(false); return; }
    if (r.status === 409) notify("info", t("คุณส่งแบบประเมินไปแล้ว"));
    else notify("success", t("ส่งแบบประเมินเรียบร้อย"), t("ขอบคุณที่ร่วมตอบแบบประเมิน"));
    router.replace("/my");
    router.refresh();
  }

  // รวมข้อให้ดาวที่ต่อกัน + หัวข้อส่วนเดียวกัน เป็นการ์ดเดียว
  const blocks: { i: number; section?: string; q?: Question; group?: { q: Question; i: number }[] }[] = [];
  survey.questions.forEach((q, i) => {
    const last = blocks[blocks.length - 1];
    if (q.type === "rating" && q.section) {
      if (last?.group && last.section === q.section) last.group.push({ q, i });
      else blocks.push({ i, section: q.section, group: [{ q, i }] });
    } else blocks.push({ i, section: q.section, q });
  });

  const chip = (on: boolean) =>
    `flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[0.9375rem] transition-colors ${on ? "border-brand bg-orange-50 font-semibold text-brand" : "border-line bg-surface"}`;

  return (
    <form onSubmit={submit} className="space-y-3">
      {blocks.map((b, bi) => (
        <div key={bi} className="space-y-3">
          {b.section && (b.i === 0 || survey.questions[b.i - 1].section !== b.section) && (
            <h2 className="px-1 pt-2 text-[1.0625rem] font-bold text-brand">{b.section}</h2>
          )}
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
      <button className="btn w-full" disabled={busy || preview}>{preview ? t("ส่งแบบประเมินและรับตั๋วรางวัล (ตัวอย่าง)") : busy ? t("กำลังส่ง...") : t("ส่งแบบประเมินและรับตั๋วรางวัล")}</button>
    </form>
  );
}
