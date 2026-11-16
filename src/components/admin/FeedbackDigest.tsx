import { analyzeFeedback } from "@/lib/feedback";

/**
 * สรุปความเห็นแบบข้อความ: แสดงเป็นชิปประเด็น (ชื่อ + จำนวนคน) ดูทีเดียวจบ
 * ส้ม = มีคนเสนอให้ปรับปรุง, เขียว = คำชม · ตัวอย่างความเห็นพับไว้ให้กดดู
 * คำชมทั่วไป (เช่น "ดีมาก สนุกมาก") นับเป็นตัวเลขเดียว ไม่แสดงรายข้อความ
 */
export default function FeedbackDigest({ texts, max = 8 }: { texts: string[]; max?: number }) {
  const f = analyzeFeedback(texts);
  if (f.total === 0) return null;
  const topics = f.topics.slice(0, max);
  const improveTotal = f.topics.reduce((a, t) => a + t.improve, 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-surface-2 px-2 py-2"><p className="text-lg font-extrabold leading-none">{f.total}</p><p className="mt-1 text-[0.75rem] text-muted">ความเห็นทั้งหมด</p></div>
        <div className="rounded-xl bg-surface-2 px-2 py-2"><p className="text-lg font-extrabold leading-none">{f.useful}</p><p className="mt-1 text-[0.75rem] text-muted">ระบุประเด็น</p></div>
        <div className={`rounded-xl px-2 py-2 ${improveTotal > 0 ? "bg-orange-50" : "bg-surface-2"}`}><p className={`text-lg font-extrabold leading-none ${improveTotal > 0 ? "text-orange-600" : ""}`}>{improveTotal}</p><p className="mt-1 text-[0.75rem] text-muted">ควรปรับปรุง</p></div>
      </div>

      {f.useful === 0 && <p className="rounded-lg bg-surface-2 px-3 py-2 text-[0.8125rem] text-muted">ยังไม่มีข้อเสนอแนะที่ระบุประเด็นชัดเจน ตอนนี้เป็นคำชมทั่วไป {f.generic} รายการ</p>}

      {topics.length > 0 && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <span key={t.key} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8125rem] font-semibold ${t.improve > 0 ? "bg-orange-50 text-orange-700" : "bg-emerald-50 text-emerald-700"}`}>
                {t.label}
                <b className="rounded-full bg-white/70 px-1.5 tabular-nums">{t.total}</b>
              </span>
            ))}
          </div>
          <p className="text-[0.75rem] text-muted"><span className="font-bold text-orange-600">ส้ม</span> = มีคนเสนอให้ปรับปรุง · <span className="font-bold text-emerald-700">เขียว</span> = คำชม · ตัวเลข = จำนวนคนที่พูดถึง · คำชมทั่วไป {f.generic} รายการไม่นับในนี้</p>

          <details className="group rounded-xl border border-line">
            <summary className="cursor-pointer list-none px-3 py-2 text-[0.8125rem] font-bold text-brand marker:hidden">ดูตัวอย่างความเห็น ▾</summary>
            <ul className="space-y-2.5 border-t border-line px-3 py-3">
              {topics.map((t) => (
                <li key={t.key}>
                  <p className="text-[0.8125rem] font-bold">{t.label}{t.improve > 0 && <span className="ml-1.5 text-orange-600">· ควรปรับปรุง {t.improve} คน</span>}</p>
                  <p className="mt-0.5 text-[0.8125rem] leading-snug text-slate-500">“{t.examples[0]}”</p>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}

      {f.other.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[0.8125rem] font-semibold text-muted">ข้อเสนอแนะอื่น ๆ</p>
          {f.other.slice(0, 2).map((t, i) => <p key={i} className="line-clamp-2 rounded-lg bg-surface-2 px-3 py-1.5 text-[0.8125rem] text-slate-600">“{t}”</p>)}
        </div>
      )}
    </div>
  );
}
