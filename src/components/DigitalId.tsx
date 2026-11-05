import CheckedInOverlay from "@/components/CheckedInOverlay";
import { getT } from "@/lib/i18n-server";

/** บัตรประจำตัวดิจิทัล (คอลัมน์ขวาบนเดสก์ท็อป): QR ใหญ่ + รหัส · เช็คอินแล้วจะมีกรอบเขียวทับ QR (ชื่อ โรงเรียน รอบ อยู่ที่การ์ดโปรไฟล์ด้านบนแล้ว) */
export default async function DigitalId({ code, qr, checkedIn }: { code: string; qr: string; checkedIn: boolean }) {
  const t = await getT();
  return (
    <section className="card overflow-hidden p-5 text-center">
      <p className="text-[0.75rem] font-bold uppercase tracking-[.2em] text-muted">Digital ID</p>
      <div className="relative mx-auto mt-3 w-full max-w-[260px] rounded-2xl bg-white p-3 shadow-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="block aspect-square w-full" />
        {checkedIn && <CheckedInOverlay />}
      </div>
      {!checkedIn && <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3.5 py-1 text-[0.8125rem] font-bold text-brand">● {t("รอสแกนเช็คอิน")}</p>}
      <p className="mx-auto mt-3 w-fit rounded-xl bg-surface-2 px-4 py-1.5 font-mono text-[1.0625rem] font-bold tracking-[.25em]">{code}</p>
    </section>
  );
}
