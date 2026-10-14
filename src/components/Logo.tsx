/** พื้นที่สำรองสำหรับโลโก้ — เปลี่ยนเป็น <Image src="/logo.svg" .../> เมื่อได้ไฟล์จริง */
export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`grid h-10 w-10 place-items-center rounded-xl border border-dashed text-[10px] font-bold ${
          light ? "border-white/60 text-white/80" : "border-line text-muted"
        }`}
      >
        LOGO
      </div>
      <div className={`text-left leading-tight ${light ? "text-white" : "text-ink"}`}>
        <div className="text-[11px] opacity-80">College of Arts, Media and Technology</div>
        <div className="text-base font-extrabold">CAMT Openhouse69</div>
      </div>
    </div>
  );
}
