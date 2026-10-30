/** บัตรประจำตัวดิจิทัล (คอลัมน์ขวาบนเดสก์ท็อป): QR ใหญ่ + ชื่อ + โรงเรียน + รหัส + สถานะเช็คอิน */
export default function DigitalId({ name, school, slot, code, qr, checkedIn }: { name: string; school: string | null; slot: string | null; code: string; qr: string; checkedIn: boolean }) {
  return (
    <section className="card overflow-hidden p-5 text-center">
      <p className="text-[0.75rem] font-bold uppercase tracking-[.2em] text-muted">Digital ID</p>
      <div className="relative mx-auto mt-3 w-full max-w-[260px] rounded-2xl bg-white p-3 shadow-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="block aspect-square w-full" />
      </div>
      <p className={`mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[0.8125rem] font-bold ${checkedIn ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-brand"}`}>
        {checkedIn ? "✓ เช็คอินแล้ว" : "● รอสแกนเช็คอิน"}
      </p>
      <h2 className="mt-3 text-[1.25rem] font-extrabold leading-tight">{name}</h2>
      {school && <p className="mt-0.5 text-[0.875rem] text-muted">{school}</p>}
      {slot && <p className="mt-2 inline-block rounded-lg bg-orange-50 px-3 py-1 text-[0.8125rem] font-semibold text-brand">รอบเยี่ยมชม {slot}</p>}
      <p className="mx-auto mt-3 w-fit rounded-xl bg-surface-2 px-4 py-1.5 font-mono text-[1.0625rem] font-bold tracking-[.25em]">{code}</p>
    </section>
  );
}
