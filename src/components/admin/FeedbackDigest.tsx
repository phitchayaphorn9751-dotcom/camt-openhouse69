import { analyzeFeedback, topWords } from "@/lib/feedback";

type Item = { text: string; tag?: string };

function Block({ title, tone, items, words }: { title: string; tone: "bad" | "good"; items: Item[]; words: { word: string; n: number }[] }) {
  const c = tone === "bad" ? { box: "border-orange-200 bg-orange-50/50", head: "text-orange-700", chip: "bg-orange-100 text-orange-800", dot: "bg-orange-500" } : { box: "border-emerald-200 bg-emerald-50/50", head: "text-emerald-700", chip: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" };
  return (
    <div className={`rounded-xl border p-3.5 ${c.box}`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className={`text-[0.9375rem] font-extrabold ${c.head}`}>{title}</p>
        <span className="text-[1.25rem] font-extrabold tabular-nums">{items.length}<span className="ml-1 text-[0.75rem] font-semibold text-muted">ความเห็น</span></span>
      </div>
      {items.length === 0 ? <p className="mt-2 text-[0.8125rem] text-muted">ไม่มี</p> : (
        <>
          {words.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {words.map((w) => <span key={w.word} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.875rem] font-semibold ${c.chip}`}>{w.word}<b className="rounded-full bg-white/70 px-1.5 text-[0.75rem] tabular-nums">{w.n}</b></span>)}
            </div>
          )}
          <details className="mt-2.5">
            <summary className="cursor-pointer list-none text-[0.8125rem] font-bold text-brand marker:hidden">ดูข้อความจริง ({items.length}) ▾</summary>
            <ul className="mt-2 space-y-1.5">
              {items.map((x, i) => (
                <li key={i} className="flex gap-2 text-[0.8125rem] leading-snug text-body">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${c.dot}`} />
                  <span>{x.text}{x.tag && <span className="ml-1.5 rounded-full bg-white px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">{x.tag}</span>}</span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

/**
 * สรุปความเห็นแบบข้อความ: 2 กลุ่ม ปัญหา/ควรปรับปรุง และ ชื่นชม — แต่ละกลุ่มสรุปเป็นคำที่พูดถึงบ่อย (ตัวเลข = จำนวนความเห็นที่มีคำนั้น)
 * แล้วกด "ดูข้อความจริง" เพื่ออ่านความเห็นทีละข้อ
 */
export default function FeedbackDigest({ texts }: { texts: string[] }) {
  const f = analyzeFeedback(texts);
  if (f.total === 0) return null;
  const problemTexts = f.problems.map((p) => p.text);
  return (
    <div className="space-y-3">
      <p className="text-[0.875rem]"><b className="text-[1.25rem] font-extrabold tabular-nums">{f.total}</b> ความเห็นทั้งหมด{f.none > 0 && <span className="text-muted"> · ตอบว่า “ไม่มี” {f.none} คน (ไม่นับในสองกลุ่มด้านล่าง)</span>}</p>
      <Block title="ปัญหา / ควรปรับปรุง" tone="bad" items={f.problems.map((p) => ({ text: p.text, tag: p.topics.slice(0, 2).join(" · ") || undefined }))} words={topWords(problemTexts, 12)} />
      <Block title="ชื่นชม" tone="good" items={f.praises.map((text) => ({ text }))} words={topWords(f.praises, 12, f.praises.length > 20 ? 2 : 1)} />
      <p className="text-[0.75rem] text-muted">คำสรุปจากข้อความจริงโดยอัตโนมัติ ตัวเลขข้างคำคือจำนวนความเห็นที่พูดถึงคำนั้น · ความเห็นที่เป็นกลางหรือคำชมทั่วไปรวมอยู่ในกลุ่มชื่นชม</p>
    </div>
  );
}
