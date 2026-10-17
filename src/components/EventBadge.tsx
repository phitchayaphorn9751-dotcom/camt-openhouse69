/** ป้ายข้อมูลงานสั้นๆ บนหน้าแรก: ชื่อธีม วันที่ และสถานที่ */
export default function EventBadge() {
  return (
    <section className="pp-surface p-4 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[.3em]" style={{ color: "var(--pp-nav-on-text)" }}>Design your future</p>
      <p className="mt-1.5 text-[18px] font-bold" style={{ color: "var(--pp-text)" }}>12–13 พฤศจิกายน 2569</p>
      <p className="pp-muted mt-0.5 text-[13px]">วิทยาลัยศิลปะ สื่อ และเทคโนโลยี มหาวิทยาลัยเชียงใหม่</p>
    </section>
  );
}
