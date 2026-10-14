import QRCode from "qrcode";
import { qrPayload } from "@/lib/code";

/** บัตรเข้างานรูปตั๋ว: หัวตั๋ว = ชื่อผู้ใช้ เส้นปะฉีก แล้วส่วนล่างเป็น QR */
export default async function TicketCard({
  code, name, school, checkedInAt,
}: { code: string; name: string; school: string | null; checkedInAt: string | null }) {
  const qr = await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 640, errorCorrectionLevel: "M" });
  const at = checkedInAt
    ? new Date(checkedInAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;
  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-6 pt-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[.22em] text-brand">CAMT Openhouse69</p>
        <p className="mt-2 text-2xl font-extrabold leading-tight">{name}</p>
        {school && <p className="mt-1 text-[14px] text-muted">{school}</p>}
      </div>
      <div className="ticket-bottom px-6 pb-6 pt-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-64" />
        <p className="mt-3 font-mono text-lg font-bold tracking-wider">{code}</p>
        {at && (
          <p className="mt-3 inline-block rounded-full bg-green-50 px-4 py-1.5 text-[13px] font-semibold text-green-700">
            ✓ เช็คอินแล้ว {at} น.
          </p>
        )}
      </div>
    </div>
  );
}
