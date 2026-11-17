import { analyzeFeedback } from "@/lib/feedback";

const PREVIEW = 3;

function Group({ label, total, texts, improve = [], tone }: { label: string; total: number; texts: string[]; improve?: string[]; tone: "orange" | "green" | "gray" }) {
  const bad = new Set(improve);
  const dot = tone === "orange" ? "bg-orange-500" : tone === "green" ? "bg-emerald-500" : "bg-slate-400";
  const shown = texts.slice(0, PREVIEW), more = texts.slice(PREVIEW);
  const li = (t: string, i: number) => (
    <li key={i} className="flex gap-2 text-[0.8125rem] leading-snug text-body">
      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${bad.has(t) ? "bg-orange-500" : dot}`} />
      <span className={bad.has(t) ? "font-semibold text-orange-800" : ""}>{t}</span>
    </li>
  );
  return (
    <li className="rounded-xl border border-line bg-white p-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-[0.9375rem] font-bold leading-snug">{label}</p>
        <span className="shrink-0 text-[0.9375rem] font-extrabold tabular-nums">{total} <span className="text-[0.75rem] font-semibold text-muted">ความเห็น</span></span>
      </div>
      {texts.length > 0 && (
        <>
          <ul className="mt-2 space-y-1.5">{shown.map(li)}</ul>
          {more.length > 0 && (
            <details className="mt-1.5">
              <summary className="cursor-pointer list-none text-[0.75rem] font-bold text-brand marker:hidden">ดูอีก {more.length} ความเห็น ▾</summary>
              <ul className="mt-1.5 space-y-1.5">{more.map((t, i) => li(t, i + PREVIEW))}</ul>
            </details>
          )}
        </>
      )}
    </li>
  );
}

/**
 * สรุปความเห็นแบบข้อความ: แสดงจำนวนความเห็นทั้งหมด แล้วจัดกลุ่มตามประเด็น
 * แต่ละกลุ่มมีจำนวน + ประเด็นที่คนพูด (ข้อความจริง ไม่ซ้ำกัน) · ข้อความสีส้ม = เป็นข้อเสนอแนะ/ปัญหา
 */
export default function FeedbackDigest({ texts }: { texts: string[] }) {
  const f = analyzeFeedback(texts);
  if (f.total === 0) return null;
  return (
    <div className="space-y-3">
      <p className="text-[0.875rem]"><b className="text-[1.25rem] font-extrabold tabular-nums">{f.total}</b> ความเห็นทั้งหมด · จัดกลุ่มตามประเด็น</p>
      <ul className="space-y-2">
        {f.topics.map((t) => <Group key={t.key} label={t.label} total={t.total} texts={t.examples} improve={t.improveTexts} tone={t.improve > 0 ? "orange" : "green"} />)}
        {f.other.length > 0 && <Group label="ประเด็นอื่น ๆ" total={f.other.length} texts={f.other} tone="gray" />}
        {f.generic > 0 && <Group label="คำชมทั่วไป" total={f.generic} texts={f.genericTexts} tone="gray" />}
      </ul>
      <p className="text-[0.75rem] text-muted">ข้อความ<span className="font-semibold text-orange-700">สีส้ม</span>คือข้อเสนอแนะ/ปัญหา · หนึ่งความเห็นอาจอยู่หลายประเด็นพร้อมกัน จึงรวมแต่ละกลุ่มแล้วอาจมากกว่าจำนวนทั้งหมด</p>
    </div>
  );
}
