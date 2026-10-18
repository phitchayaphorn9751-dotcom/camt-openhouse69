import { analyzeFeedback } from "@/lib/feedback";

/**
 * สรุปความเห็นแบบข้อความ: จัดกลุ่มตามประเด็นที่คนพูดถึง ชูข้อเสนอแนะ/ปัญหาก่อน
 * และซ่อนคำชมทั่วไป (เช่น "ดีมาก สนุกมาก") ไว้เป็นตัวเลขเดียว
 */
export default function FeedbackDigest({ texts, max = 5 }: { texts: string[]; max?: number }) {
  const f = analyzeFeedback(texts);
  if (f.total === 0) return null;
  const topics = f.topics.slice(0, max);
  const top = Math.max(1, ...topics.map((t) => t.total));

  return (
    <div className="space-y-2.5">
      <p className="text-[0.8125rem] text-muted">
        ความเห็นที่มีสาระ <b className="text-ink">{f.useful}</b> จาก {f.total}
        {f.generic > 0 && <> · คำชมทั่วไป {f.generic} รายการ (ไม่แสดง)</>}
      </p>

      {f.useful === 0 && <p className="rounded-lg bg-[#f6f7fb] px-3 py-2 text-[0.8125rem] text-muted">ยังไม่มีข้อเสนอแนะที่ระบุประเด็นชัดเจน ตอนนี้เป็นคำชมทั่วไป</p>}

      {topics.length > 0 && (
        <ul className="space-y-3">
          {topics.map((t) => (
            <li key={t.key}>
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[0.875rem] font-semibold">{t.label}</span>
                <span className="flex shrink-0 items-center gap-1.5 text-[0.8125rem]">
                  {t.improve > 0 ? (
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 font-bold text-orange-600">ควรปรับปรุง {t.improve}</span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">คำชม</span>
                  )}
                  <span className="text-muted">{t.total} คน</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#eef1f6]">
                <div className="h-full rounded-full" style={{ width: `${Math.max(6, (t.total / top) * 100)}%`, background: t.improve > 0 ? "#f15a24" : "#10b981" }} />
              </div>
              {t.examples[0] && <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-snug text-slate-500">“{t.examples[0]}”</p>}
            </li>
          ))}
        </ul>
      )}

      {f.other.length > 0 && (
        <div className="space-y-1.5 border-t border-line pt-2.5">
          <p className="text-[0.8125rem] font-semibold text-muted">ข้อเสนอแนะอื่น ๆ</p>
          {f.other.slice(0, 2).map((t, i) => <p key={i} className="line-clamp-2 rounded-lg bg-[#f6f7fb] px-3 py-1.5 text-[0.8125rem] text-slate-600">“{t}”</p>)}
        </div>
      )}
    </div>
  );
}
