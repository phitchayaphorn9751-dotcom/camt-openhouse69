import Link from "next/link";

/** ชื่อแบรนด์บนหัวเว็บ (ใช้เหมือนกันทั้งหน้าน้องและหน้าแอดมิน) */
export default function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="CAMT Nextopia">
      <span className="grid h-9 w-9 place-items-center rounded-xl text-[1.0625rem] font-black text-white shadow-md shadow-orange-500/30" style={{ background: "linear-gradient(135deg,#6a45e8,#f26b1d)" }}>N</span>
      <span className="leading-tight">
        <span className="text-chrome block text-[1.1875rem] font-extrabold tracking-tight">CAMT Nextopia</span>
        <span className="hidden text-[0.75rem] text-muted sm:block">Open House 2026</span>
      </span>
    </Link>
  );
}
