import Link from "next/link";

/** ชื่อแบรนด์บนหัวเว็บ (ใช้เหมือนกันทั้งหน้าน้องและหน้าแอดมิน): ลูกบาศก์ + CAMT NEXTOPIA โครเมียม + ชิป 2026 */
export default function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="CAMT Nextopia">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/20 shadow-md shadow-orange-500/30" style={{ background: "linear-gradient(135deg,#ff6b00,#c2410c)" }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 2l9 5v10l-9 5-9-5V7z" /><path d="M12 22V12M3 7l9 5 9-5" /></svg>
      </span>
      <span className="leading-tight">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-chrome font-tech text-[0.8125rem] font-black tracking-wider sm:text-[0.9375rem]">CAMT NEXTOPIA</span>
          <span className="hidden rounded px-1.5 text-[0.625rem] font-black text-black sm:inline" style={{ background: "linear-gradient(90deg,#ff7a00,#ff5500)" }}>2026</span>
        </span>
        <span className="tagline-tech hidden whitespace-nowrap !text-[0.5rem] !tracking-[.22em] sm:block">Design your future • CMU</span>
      </span>
    </Link>
  );
}
