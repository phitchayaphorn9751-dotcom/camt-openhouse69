import { analyzeFeedback, analyzeReasons } from "@/lib/feedback";

const PREVIEW = 4;

/** รวมคำตอบที่เหมือนกันเป็นบรรทัดเดียว เช่น "ดี (×7)" — จำนวนที่แสดงยังนับทุกคน */
const praiseItems = (xs: string[]) => { const m = new Map<string, number>(); for (const t of xs) m.set(t, (m.get(t) ?? 0) + 1); return [...m.entries()].map(([text, n]) => ({ text: n > 1 ? `${text} (×${n})` : text })); };

function Block({ title, tone, items, total }: { title: string; tone: "bad" | "good"; items: { text: string; tag?: string }[]; total?: number }) {
  const c = tone === "bad" ? { box: "border-orange-200 bg-orange-50/50", head: "text-orange-700", dot: "bg-orange-500" } : { box: "border-emerald-200 bg-emerald-50/50", head: "text-emerald-700", dot: "bg-emerald-500" };
  const li = (x: { text: string; tag?: string }, i: number) => (
    <li key={i} className="flex gap-2 text-[0.8125rem] leading-snug text-body">
      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${c.dot}`} />
      <span>{x.text}{x.tag && <span className="ml-1.5 rounded-full bg-white px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">{x.tag}</span>}</span>
    </li>
  );
  return (
    <div className={`rounded-xl border p-3.5 ${c.box}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className={`text-[0.9375rem] font-extrabold ${c.head}`}>{title}</p>
        <span className="text-[1.25rem] font-extrabold tabular-nums">{total ?? items.length}<span className="ml-1 text-[0.75rem] font-semibold text-muted">ความเห็น</span></span>
      </div>
      {items.length === 0 ? <p className="mt-2 text-[0.8125rem] text-muted">ไม่มี</p> : (
        <>
          <ul className="mt-2.5 space-y-1.5">{items.slice(0, PREVIEW).map(li)}</ul>
          {items.length > PREVIEW && (
            <details className="mt-2">
              <summary className="cursor-pointer list-none text-[0.75rem] font-bold text-brand marker:hidden">ดูอีก {items.length - PREVIEW} ความเห็น ▾</summary>
              <ul className="mt-2 space-y-1.5">{items.slice(PREVIEW).map((x, i) => li(x, i + PREVIEW))}</ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

/**
 * สรุปความเห็นแบบข้อความ: แบ่งเป็น 2 กลุ่ม — ปัญหา/ควรปรับปรุง และ ชื่นชม (ความเห็นละหนึ่งกลุ่ม ไม่ซ้ำกัน)
 * ปัญหามีป้ายประเด็นกำกับ (เช่น อาหาร, ห้องน้ำ) เพื่อดูว่าเรื่องอะไร
 */
export default function FeedbackDigest({ texts }: { texts: string[] }) {
  const f = analyzeFeedback(texts);
  if (f.total === 0) return null;
  return (
    <div className="space-y-3">
      <p className="text-[0.875rem]"><b className="text-[1.25rem] font-extrabold tabular-nums">{f.total}</b> ความเห็นทั้งหมด{f.none > 0 && <span className="text-muted"> · ตอบว่า “ไม่มี” {f.none} คน (ไม่นับในสองกลุ่มด้านล่าง)</span>}</p>
      <Block title="ปัญหา / ควรปรับปรุง" tone="bad" items={f.problems.map((p) => ({ text: p.text, tag: p.topics.slice(0, 2).join(" · ") || undefined }))} />
      <Block title="ชื่นชม" tone="good" items={praiseItems(f.praises)} total={f.praises.length} />
      <p className="text-[0.75rem] text-muted">ระบบแบ่งอัตโนมัติจากคำในข้อความ ความเห็นที่เป็นกลางหรือคำชมทั่วไปรวมอยู่ในกลุ่มชื่นชม</p>
    </div>
  );
}

/**
 * "เหตุผลที่ประทับใจ": จัดเป็นกลุ่มคำ (สนุก / รุ่นพี่ / เกม / ความรู้ ฯลฯ) แต่ละกลุ่มมีจำนวนความเห็น คำที่พูดถึงบ่อย และกดดูข้อความจริงได้
 * ความเห็นหนึ่งข้ออยู่ได้หลายกลุ่ม จึงรวมแต่ละกลุ่มแล้วอาจมากกว่าจำนวนทั้งหมด
 */
export function ReasonDigest({ texts }: { texts: string[] }) {
  const r = analyzeReasons(texts);
  if (r.total + r.blank === 0) return null;
  return (
    <div className="space-y-3">
      <p className="text-[0.875rem]"><b className="text-[1.25rem] font-extrabold tabular-nums">{r.total}</b> ความเห็น{r.blank > 0 && <span className="text-muted"> · ไม่ได้ระบุเหตุผล {r.blank} คน (ไม่นับ)</span>}</p>
      <ul className="space-y-2">
        {r.groups.map((g) => (
          <li key={g.key} className="rounded-xl border border-line bg-white p-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 text-[0.9375rem] font-bold leading-snug">{g.label}</p>
              <span className="shrink-0 text-[1.25rem] font-extrabold tabular-nums">{g.texts.length}<span className="ml-1 text-[0.75rem] font-semibold text-muted">ความเห็น</span></span>
            </div>
            {g.words.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{g.words.map((w) => <span key={w.word} className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-[0.875rem] font-semibold text-orange-800">{w.word}<b className="rounded-full bg-white px-1.5 text-[0.75rem] tabular-nums">{w.n}</b></span>)}</div>}
            <details className="mt-2">
              <summary className="cursor-pointer list-none text-[0.8125rem] font-bold text-brand marker:hidden">ดูข้อความจริง ({g.texts.length}) ▾</summary>
              <ul className="mt-2 space-y-1.5">{g.texts.map((t, i) => <li key={i} className="flex gap-2 text-[0.8125rem] leading-snug text-body"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" /><span>{t}</span></li>)}</ul>
            </details>
          </li>
        ))}
        {r.other.length > 0 && (
          <li className="rounded-xl border border-line bg-surface-2/60 p-3.5">
            <div className="flex items-baseline justify-between gap-3"><p className="text-[0.9375rem] font-bold">อื่น ๆ</p><span className="text-[1.25rem] font-extrabold tabular-nums">{r.other.length}<span className="ml-1 text-[0.75rem] font-semibold text-muted">ความเห็น</span></span></div>
            <details className="mt-2"><summary className="cursor-pointer list-none text-[0.8125rem] font-bold text-brand marker:hidden">ดูข้อความจริง ({r.other.length}) ▾</summary>
              <ul className="mt-2 space-y-1.5">{r.other.map((t, i) => <li key={i} className="text-[0.8125rem] leading-snug text-body">• {t}</li>)}</ul>
            </details>
          </li>
        )}
      </ul>
    </div>
  );
}
