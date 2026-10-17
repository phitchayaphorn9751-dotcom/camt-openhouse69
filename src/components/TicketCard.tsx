import QRCode from "qrcode";
import { qrPayload } from "@/lib/code";

/** ตั๋วเช็คอิน (ขาว มีรอยปรุ 2 ช่วง): ชื่อ → QR (ซ่อนได้เมื่อได้ตั๋วรางวัลแล้ว) + สถานะเช็คอิน → รหัส */
export default async function TicketCard({
  code, name, school, slot, checkedInAt, hideQr = false,
}: { code: string; name: string; school: string | null; slot?: string | null; checkedInAt: string | null; hideQr?: boolean }) {
  const qr = hideQr ? "" : await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 640, errorCorrectionLevel: "M" });
  const at = checkedInAt
    ? new Date(checkedInAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;
  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-5 pt-6 text-center">
        <p className="text-[12px] font-bold uppercase tracking-[.22em] text-brand">CAMT Nextopia</p>
        <p className="mt-2 text-2xl font-extrabold leading-tight text-[#1b2a4a]">{name}</p>
        {school && <p className="mt-1 text-[14px] text-muted">{school}</p>}
        {slot && <p className="mt-3 inline-block rounded-lg bg-orange-50 px-3 py-1.5 text-[13px] font-semibold text-orange-600">รอบเยี่ยมชม {slot}</p>}
      </div>
      <div className="ticket-mid px-6 py-5 text-center">
        {!hideQr && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-60" />
        )}
        {at ? (
          <p className={`inline-block rounded-full bg-emerald-50 px-4 py-1.5 text-[13px] font-semibold text-emerald-600 ${hideQr ? "" : "mt-4"}`}>✓ เช็คอินแล้ว {at} น.</p>
        ) : (
          !hideQr && <p className="mt-3 text-[13px] text-muted">แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน</p>
        )}
      </div>
      <div className="ticket-bottom px-6 pb-5 pt-4 text-center">
        <p className="font-mono text-xl font-bold tracking-[.3em] text-[#1b2a4a]">{code}</p>
      </div>
    </div>
  );
}
