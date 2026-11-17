import { analyzeFeedback } from "@/lib/feedback";

const PREVIEW = 4;

function Block({ title, tone, items }: { title: string; tone: "bad" | "good"; items: { text: string; tag?: string }[] }) {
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
        <span className="text-[1.25rem] font-extrabold tabular-nums">{items.length}<span className="ml-1 text-[0.75rem] font-semibold text-muted">ความเห็น</span></span>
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
      <Block title="ชื่นชม" tone="good" items={f.praises.map((text) => ({ text }))} />
      <p className="text-[0.75rem] text-muted">ระบบแบ่งอัตโนมัติจากคำในข้อความ ความเห็นที่เป็นกลางหรือคำชมทั่วไปรวมอยู่ในกลุ่มชื่นชม</p>
    </div>
  );
}
