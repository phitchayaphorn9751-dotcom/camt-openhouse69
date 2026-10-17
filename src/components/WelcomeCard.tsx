import Link from "next/link";

/** State 2 (เช็คอินแล้ว): ซ่อน QR แสดงข้อความต้อนรับ + ปุ่มใหญ่ไปทำแบบประเมิน (ให้ทำหลังเยี่ยมชมงานเสร็จ) */
export default function WelcomeCard({ name, school, checkedInAt, code }: { name: string; school: string | null; checkedInAt: string; code: string }) {
  const at = new Date(checkedInAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
  return (
    <section className="card px-5 py-7 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-3xl">✅</div>
      <h2 className="mt-3 text-[22px] font-extrabold leading-tight text-[#1b2a4a]">ยินดีต้อนรับเข้าสู่งาน</h2>
      <p className="mt-3 text-[17px] font-bold leading-snug text-[#1b2a4a]">{name}</p>
      {school && <p className="mt-0.5 text-[14px] text-muted">{school}</p>}
      <p className="mt-2 inline-block rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-600">เช็คอินแล้ว {at} น.</p>

      <Link
        href="/survey"
        className="mt-6 block rounded-2xl px-5 py-5 text-white active:scale-[.99]"
        style={{ background: "linear-gradient(135deg,#f15a24,#f59e0b)", boxShadow: "0 10px 24px rgba(241,90,36,.35)" }}
      >
        <span className="block text-[26px] leading-none">📝</span>
        <span className="mt-2 block text-[18px] font-extrabold leading-snug">กดทำแบบประเมิน</span>
        <span className="block text-[14px] font-semibold text-white/90">(เพื่อรับตั๋วของรางวัล)</span>
      </Link>
      <p className="mt-3 text-[13px] leading-snug text-muted">แนะนำให้ทำหลังจากเยี่ยมชมงานเสร็จ แล้วค่อยมารับตั๋วของรางวัล</p>
      <p className="mt-4 font-mono text-[12px] font-bold tracking-[.25em] text-slate-400">{code}</p>
    </section>
  );
}
