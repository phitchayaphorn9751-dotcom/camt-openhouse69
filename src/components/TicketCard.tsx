import QRCode from "qrcode";
import { qrPayload } from "@/lib/code";

/** State 1 (ยังไม่เช็คอิน): ตั๋วสีขาวมีรอยปรุ 2 ช่วง ชื่อ → QR ใหญ่ให้เจ้าหน้าที่สแกน → รหัส */
export default async function TicketCard({
  code, name, school, slot,
}: { code: string; name: string; school: string | null; slot?: string | null }) {
  const qr = await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 720, errorCorrectionLevel: "M" });
  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-5 pt-6 text-center">
        <p className="text-[12px] font-bold uppercase tracking-[.22em] text-brand">CAMT Nextopia</p>
        <p className="mt-2 text-2xl font-extrabold leading-tight text-[#1b2a4a]">{name}</p>
        {school && <p className="mt-1 text-[14px] text-muted">{school}</p>}
        {slot && <p className="mt-3 inline-block rounded-lg bg-orange-50 px-3 py-1.5 text-[13px] font-semibold text-orange-600">รอบเยี่ยมชม {slot}</p>}
      </div>
      <div className="ticket-mid px-5 py-5 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-72" />
        <p className="mt-3 text-[13px] text-muted">แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน</p>
      </div>
      <div className="ticket-bottom px-6 pb-5 pt-4 text-center">
        <p className="font-mono text-xl font-bold tracking-[.3em] text-[#1b2a4a]">{code}</p>
      </div>
    </div>
  );
}
