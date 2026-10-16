import type { Survey } from "@/lib/survey";

type Row = { answers: Record<string, unknown> };

/** สรุปผลการประเมินรายข้อ (คำนวณฝั่งเซิร์ฟเวอร์) */
export default function SurveyResults({ survey, rows }: { survey: Survey; rows: Row[] }) {
  if (survey.questions.length === 0) return null;
  const n = rows.length;
  return (
    <div className="space-y-4">
      {survey.questions.map((q, i) => {
        const vals = rows.map((r) => r.answers[q.id]).filter((v) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0));
        return (
          <section key={q.id} className="card p-5 md:p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold">{i + 1}. {q.label}</h3>
              <span className="shrink-0 text-[13px] text-muted">{vals.length} คำตอบ</span>
            </div>

            {q.type === "rating" && (() => {
              const nums = vals.map(Number);
              const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
              return (
                <div className="mt-3">
                  <div className="flex items-baseline gap-2"><span className="text-4xl font-extrabold text-brand">{avg.toFixed(2)}</span><span className="text-muted">/ 5</span></div>
                  <div className="mt-3 space-y-1.5">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const c = nums.filter((x) => x === star).length;
                      return <Bar key={star} label={`${star} ★`} count={c} total={nums.length} />;
                    })}
                  </div>
                </div>
              );
            })()}

            {(q.type === "single" || q.type === "multi") && (
              <div className="mt-3 space-y-1.5">
                {(q.options ?? []).map((o) => {
                  const c = vals.filter((v) => (Array.isArray(v) ? v.includes(o) : v === o)).length;
                  return <Bar key={o} label={o} count={c} total={vals.length} />;
                })}
              </div>
            )}

            {q.type === "text" && (
              <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                {vals.length === 0 && <li className="text-muted">ยังไม่มีคำตอบ</li>}
                {vals.slice(-30).reverse().map((v, k) => (
                  <li key={k} className="rounded-lg bg-page px-3.5 py-2.5 text-[14px]">{String(v)}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {n === 0 && <p className="text-center text-muted">ยังไม่มีผู้ทำแบบประเมิน</p>}
    </div>
  );
}

function Bar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-[13px] md:grid-cols-[minmax(0,14rem)_1fr_auto]">
      <span className="truncate">{label}</span>
      <div className="h-2.5 overflow-hidden rounded-full bg-page"><div className="bg-brand-gradient h-full rounded-full" style={{ width: `${pct}%` }} /></div>
      <span className="w-20 text-right text-muted">{count} ({pct}%)</span>
    </div>
  );
}
