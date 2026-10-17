import Link from "next/link";

/** การ์ดแบบประเมินบนหน้าตั๋ว: รอทำ = ปุ่มส้มเต็มความกว้าง / ทำแล้ว = ย่อเหลือแถบขอบคุณ */
export default function SurveyCard({ done, description }: { done: boolean; description?: string }) {
  if (done) {
    return (
      <section className="card flex items-center gap-3 p-4">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-emerald-500 text-lg font-bold text-white">✓</span>
        <div className="min-w-0">
          <p className="font-bold text-[#1b2a4a]">แบบประเมินความพึงพอใจ</p>
          <p className="text-[13px] leading-snug text-muted">ขอบคุณที่ทำแบบประเมิน คุณได้รับตั๋วแลกของรางวัลแล้ว</p>
        </div>
      </section>
    );
  }
  return (
    <section className="card p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-orange-50 text-2xl">📝</span>
        <div className="min-w-0">
          <p className="font-bold text-[#1b2a4a]">แบบประเมินความพึงพอใจ</p>
          <p className="mt-0.5 text-[13px] leading-snug text-muted">{description || "กรุณาตอบแบบประเมินเพื่อรับตั๋วแลกของรางวัล"}</p>
        </div>
      </div>
      <Link href="/survey" className="btn mt-3 w-full">ทำแบบประเมินเพื่อรับตั๋วรางวัล</Link>
    </section>
  );
}
