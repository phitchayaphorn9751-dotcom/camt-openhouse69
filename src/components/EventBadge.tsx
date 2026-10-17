/** ป้ายข้อมูลงานสั้นๆ บนหน้าแรก: ชื่อธีม วันที่ และสถานที่ */
export default function EventBadge() {
  return (
    <section
      className="rounded-2xl p-4 text-center backdrop-blur-md"
      style={{ background: "linear-gradient(135deg, rgba(168,85,247,.16), rgba(15,23,42,.8) 55%, rgba(34,211,238,.12))", border: "1px solid rgba(148,163,184,.25)" }}
    >
      <p className="text-[11px] font-bold uppercase tracking-[.3em]" style={{ background: "linear-gradient(90deg,#fb923c,#c084fc,#22d3ee)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
        Design your future
      </p>
      <p className="mt-1.5 text-[18px] font-bold text-white">12–13 พฤศจิกายน 2569</p>
      <p className="mt-0.5 text-[13px] text-slate-400">วิทยาลัยศิลปะ สื่อ และเทคโนโลยี มหาวิทยาลัยเชียงใหม่</p>
    </section>
  );
}
