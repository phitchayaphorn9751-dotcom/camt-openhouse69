import Link from "next/link";
import FeedbackDigest, { ReasonDigest } from "@/components/admin/FeedbackDigest";
import type { Question, Survey } from "@/lib/survey";

type Answers = Record<string, unknown>;
const present = (v: unknown) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
const pct = (c: number, t: number) => (t ? Math.round((c / t) * 100) : 0);
const n1 = (v: number) => v.toLocaleString("th-TH", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function Bar({ value, color = "#ff7a00" }: { value: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

function QuestionDigest({ q, i, answers }: { q: Question; i: number; answers: Answers[] }) {
  const vals = answers.map((a) => a[q.id]).filter(present);
  const head = (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <p className="min-w-0 text-[0.9375rem] font-bold leading-snug">{i + 1}. {q.label}</p>
      <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[0.75rem] font-semibold text-muted">{vals.length} คน</span>
    </div>
  );
  const box = "rounded-2xl border border-line bg-surface-2/60 p-3.5";
  if (vals.length === 0) return <li className={box}>{head}<p className="text-[0.8125rem] text-muted">ยังไม่มีคำตอบข้อนี้</p></li>;

  if (q.type === "single" || q.type === "multi") {
    const count = new Map<string, number>();
    for (const v of vals) for (const o of Array.isArray(v) ? (v as string[]) : [String(v)]) count.set(o, (count.get(o) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const max = top[0]?.[1] ?? 1;
    return (
      <li className={box}>
        {head}
        <ol className="space-y-2">
          {top.map(([label, c], k) => {
            const [name, ...rest] = label.split(" — ");
            return (
              <li key={label} className="flex items-center gap-2.5">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.75rem] font-extrabold ${k === 0 ? "bg-brand text-white" : "bg-white text-muted"}`}>{k + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.8125rem] font-semibold leading-snug">{name}{rest.length > 0 && <span className="font-normal text-muted"> — {rest.join(" — ")}</span>}</p>
                  <div className="mt-1"><Bar value={(c / max) * 100} color={k === 0 ? "#ff7a00" : "#94a3b8"} /></div>
                </div>
                <div className="w-14 shrink-0 text-right leading-tight"><p className="text-[0.9375rem] font-extrabold tabular-nums">{pct(c, vals.length)}%</p><p className="text-[0.6875rem] text-muted">{c} คน</p></div>
              </li>
            );
          })}
        </ol>
      </li>
    );
  }
  return (
    <li className={box}>
      {head}
      {q.id === "q_fav_why" || /เหตุผล/.test(q.label) ? <ReasonDigest texts={vals.map(String)} /> : <FeedbackDigest texts={vals.map(String)} />}
    </li>
  );
}

/**
 * สรุปแบบประเมินคร่าวๆ บน Dashboard: ทำงานกับคำถามใดก็ได้ที่แอดมินสร้าง (ยังไม่มีคำถาม/คำตอบก็แสดงสถานะว่างให้)
 */
export default function SurveyDigest({ survey, answers, checkedIn, bare = false }: { survey: Survey; answers: Answers[]; checkedIn: number; bare?: boolean }) {
  const done = answers.length;
  const qs = survey.questions;
  const ratingVals = qs.filter((q) => q.type === "rating").flatMap((q) => answers.map((a) => Number(a[q.id])).filter((x) => x >= 1 && x <= 5));
  const avg = ratingVals.length ? ratingVals.reduce((a, b) => a + b, 0) / ratingVals.length : null;

  return (
    <section className={bare ? "" : "card p-5 md:p-6"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">สรุปแบบประเมิน</h2>
          <span className={`rounded-full px-2 py-0.5 text-[0.8125rem] font-bold ${survey.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{survey.enabled ? "เปิดอยู่" : "ปิดอยู่"}</span>
        </div>
        <Link href="/admin/survey" className="text-[0.8125rem] font-bold text-brand hover:underline">{qs.length === 0 ? "สร้างคำถาม →" : "ดูทั้งหมด →"}</Link>
      </div>

      {qs.length === 0 ? (
        <div className="py-7 text-center">
          <p className="font-semibold text-body">ยังไม่ได้ตั้งคำถามแบบประเมิน</p>
          <p className="mt-1 text-[0.8125rem] text-muted">เมื่อสร้างคำถามและมีคนตอบ สรุปจะแสดงที่นี่อัตโนมัติ</p>
          <Link href="/admin/survey" className="btn mt-4 !min-h-10 !px-5 !text-[0.875rem]">ไปสร้างแบบประเมิน</Link>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-[0.8125rem] font-semibold text-muted">ตอบแล้ว</p>
              <p className="mt-0.5 text-2xl font-extrabold leading-none">{done.toLocaleString("th-TH")}<span className="ml-1 text-[0.8125rem] font-semibold text-muted">คน</span></p>
              <p className="mt-1 text-[0.8125rem] text-muted">{checkedIn ? `${pct(done, checkedIn)}% ของผู้เช็คอิน` : "ยังไม่มีผู้เช็คอิน"}</p>
            </div>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="text-[0.8125rem] font-semibold text-muted">คะแนนเฉลี่ย</p>
              <p className="mt-0.5 text-2xl font-extrabold leading-none text-brand">{avg == null ? "–" : n1(avg)}<span className="ml-1 text-[0.8125rem] font-semibold text-muted">{avg == null ? "" : "/ 5"}</span></p>
              <p className="mt-1 text-[0.8125rem] text-muted">{avg == null ? "ยังไม่มีข้อให้คะแนน/คำตอบ" : `จาก ${qs.filter((q) => q.type === "rating").length} ข้อให้คะแนน`}</p>
            </div>
          </div>
          {(() => {
            const rated = qs.map((q, i) => ({ q, i })).filter((x) => x.q.type === "rating");
            const rest = qs.map((q, i) => ({ q, i })).filter((x) => x.q.type !== "rating");
            const mean = (id: string) => {
              const nums = answers.map((a) => Number(a[id])).filter((x) => x >= 1 && x <= 5);
              return nums.length ? nums.reduce((p, c) => p + c, 0) / nums.length : null;
            };
            return (
              <>
                {rated.length > 0 && (
                  <div className="mt-4 border-t border-line pt-4">
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <p className="text-[0.8125rem] font-bold text-muted">คะแนนเฉลี่ยรายข้อ (เต็ม 5)</p>
                      <p className="text-[0.75rem] text-muted">แถบแสดงช่วง 1–5 เพื่อให้เห็นความต่างชัดขึ้น</p>
                    </div>
                    <ul className="space-y-1">
                      {rated.map(({ q, i }, k) => {
                        const m = mean(q.id);
                        const newGroup = q.group && q.group !== rated[k - 1]?.q.group;
                        const [name, ...restParts] = q.label.split(" — ");
                        const detail = restParts.join(" — ");
                        const color = m == null ? "#cbd5e1" : m >= 4.7 ? "#10b981" : m >= 4.5 ? "#ff7a00" : "#f59e0b";
                        return (
                          <li key={q.id}>
                            {newGroup && <p className="mb-1 mt-3 text-[0.75rem] font-bold uppercase tracking-wide text-muted">{q.group}</p>}
                            <div className="flex items-start gap-3 rounded-lg px-2 py-2 odd:bg-surface-2/60">
                              <span className="w-5 shrink-0 pt-0.5 text-right text-[0.8125rem] tabular-nums text-muted">{i + 1}</span>
                              <div className="min-w-0 flex-1">
                                <p className="text-[0.875rem] font-semibold leading-snug">{name}</p>
                                {detail && <p className="text-[0.75rem] leading-snug text-muted">{detail}</p>}
                                <div className="mt-1.5"><Bar value={m == null ? 0 : ((m - 1) / 4) * 100} color={color} /></div>
                              </div>
                              <span className="w-10 shrink-0 text-right text-[1.0625rem] font-extrabold tabular-nums" style={{ color }}>{m == null ? "–" : n1(m)}</span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {rest.length > 0 && (
                  <ul className="mt-4 space-y-3 border-t border-line pt-4">
                    {rest.map(({ q, i }) => <QuestionDigest key={q.id} q={q} i={i} answers={answers} />)}
                  </ul>
                )}
              </>
            );
          })()}
        </>
      )}
    </section>
  );
}
