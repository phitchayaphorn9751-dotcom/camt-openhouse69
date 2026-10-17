import Link from "next/link";
import type { Question, Survey } from "@/lib/survey";

type Answers = Record<string, unknown>;
const present = (v: unknown) => v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
const pct = (c: number, t: number) => (t ? Math.round((c / t) * 100) : 0);
const n1 = (v: number) => v.toLocaleString("th-TH", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function Bar({ value, color = "#f15a24" }: { value: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#eef1f6]">
      <div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

function QuestionDigest({ q, i, answers }: { q: Question; i: number; answers: Answers[] }) {
  const vals = answers.map((a) => a[q.id]).filter(present);
  const head = (
    <div className="flex items-baseline justify-between gap-3">
      <p className="min-w-0 text-[0.875rem] font-semibold leading-snug">{i + 1}. {q.label}</p>
      <span className="shrink-0 text-[0.75rem] text-muted">{vals.length} คำตอบ</span>
    </div>
  );
  if (vals.length === 0) return <li className="space-y-1">{head}<p className="text-[0.8125rem] text-muted">ยังไม่มีคำตอบข้อนี้</p></li>;

  if (q.type === "rating") {
    const nums = vals.map(Number).filter((x) => x >= 1 && x <= 5);
    const avg = nums.reduce((a, b) => a + b, 0) / (nums.length || 1);
    return (
      <li className="space-y-1.5">
        {head}
        <div className="flex items-center gap-3">
          <Bar value={(avg / 5) * 100} />
          <span className="shrink-0 text-[0.9375rem] font-extrabold text-brand">{n1(avg)}<span className="text-[0.75rem] font-semibold text-muted"> / 5</span></span>
        </div>
      </li>
    );
  }
  if (q.type === "single" || q.type === "multi") {
    const count = new Map<string, number>();
    for (const v of vals) for (const o of Array.isArray(v) ? (v as string[]) : [String(v)]) count.set(o, (count.get(o) ?? 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    return (
      <li className="space-y-1.5">
        {head}
        <div className="space-y-1.5">
          {top.map(([label, c]) => (
            <div key={label}>
              <div className="flex justify-between gap-3 text-[0.8125rem]"><span className="min-w-0 truncate">{label}</span><span className="shrink-0 font-semibold">{pct(c, vals.length)}%</span></div>
              <Bar value={pct(c, vals.length)} color="#3b82f6" />
            </div>
          ))}
        </div>
      </li>
    );
  }
  const latest = vals.map(String).slice(-2).reverse();
  return (
    <li className="space-y-1">
      {head}
      {latest.map((t, k) => <p key={k} className="line-clamp-2 rounded-lg bg-[#f6f7fb] px-3 py-1.5 text-[0.8125rem] text-slate-600">“{t}”</p>)}
    </li>
  );
}

/**
 * สรุปแบบประเมินคร่าวๆ บน Dashboard: ทำงานกับคำถามใดก็ได้ที่แอดมินสร้าง (ยังไม่มีคำถาม/คำตอบก็แสดงสถานะว่างให้)
 */
export default function SurveyDigest({ survey, answers, checkedIn }: { survey: Survey; answers: Answers[]; checkedIn: number }) {
  const done = answers.length;
  const qs = survey.questions;
  const ratingVals = qs.filter((q) => q.type === "rating").flatMap((q) => answers.map((a) => Number(a[q.id])).filter((x) => x >= 1 && x <= 5));
  const avg = ratingVals.length ? ratingVals.reduce((a, b) => a + b, 0) / ratingVals.length : null;

  return (
    <section className="card p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">สรุปแบบประเมิน</h2>
          <span className={`rounded-full px-2 py-0.5 text-[0.75rem] font-bold ${survey.enabled ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{survey.enabled ? "เปิดอยู่" : "ปิดอยู่"}</span>
        </div>
        <Link href="/admin/survey" className="text-[0.8125rem] font-bold text-brand hover:underline">{qs.length === 0 ? "สร้างคำถาม →" : "ดูทั้งหมด →"}</Link>
      </div>

      {qs.length === 0 ? (
        <div className="py-7 text-center">
          <p className="font-semibold text-[#475569]">ยังไม่ได้ตั้งคำถามแบบประเมิน</p>
          <p className="mt-1 text-[0.8125rem] text-muted">เมื่อสร้างคำถามและมีคนตอบ สรุปจะแสดงที่นี่อัตโนมัติ</p>
          <Link href="/admin/survey" className="btn mt-4 !min-h-10 !px-5 !text-[0.875rem]">ไปสร้างแบบประเมิน</Link>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#f6f7fb] p-3">
              <p className="text-[0.75rem] font-semibold text-muted">ตอบแล้ว</p>
              <p className="mt-0.5 text-2xl font-extrabold leading-none">{done.toLocaleString("th-TH")}<span className="ml-1 text-[0.8125rem] font-semibold text-muted">คน</span></p>
              <p className="mt-1 text-[0.75rem] text-muted">{checkedIn ? `${pct(done, checkedIn)}% ของผู้เช็คอิน` : "ยังไม่มีผู้เช็คอิน"}</p>
            </div>
            <div className="rounded-xl bg-[#f6f7fb] p-3">
              <p className="text-[0.75rem] font-semibold text-muted">คะแนนเฉลี่ย</p>
              <p className="mt-0.5 text-2xl font-extrabold leading-none text-brand">{avg == null ? "–" : n1(avg)}<span className="ml-1 text-[0.8125rem] font-semibold text-muted">{avg == null ? "" : "/ 5"}</span></p>
              <p className="mt-1 text-[0.75rem] text-muted">{avg == null ? "ยังไม่มีข้อให้คะแนน/คำตอบ" : `จาก ${qs.filter((q) => q.type === "rating").length} ข้อให้คะแนน`}</p>
            </div>
          </div>
          <ul className="mt-4 space-y-4 border-t border-line pt-4">
            {qs.slice(0, 4).map((q, i) => <QuestionDigest key={q.id} q={q} i={i} answers={answers} />)}
          </ul>
          {qs.length > 4 && <p className="mt-3 text-center text-[0.8125rem] text-muted">และอีก {qs.length - 4} ข้อ — <Link href="/admin/survey" className="font-bold text-brand">ดูทั้งหมด</Link></p>}
        </>
      )}
    </section>
  );
}
