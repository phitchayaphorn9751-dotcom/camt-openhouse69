import QRCode from "qrcode";
import bwipjs from "bwip-js/node";
import { qrPayload } from "@/lib/code";

/** แถบบาร์โค้ด Code 128 ของรหัสผู้เข้าร่วม (SVG สร้างฝั่งเซิร์ฟเวอร์) */
function barcodeSvg(text: string) {
  return bwipjs
    .toSVG({ bcid: "code128", text, height: 14, includetext: false, paddingwidth: 0, paddingheight: 0 })
    .replace("<svg ", '<svg preserveAspectRatio="none" ')
    .replace(/stroke="#000000"/g, 'stroke="#1e2a44"');
}

/** บัตรเข้างานรูปตั๋ว 3 ส่วน: หัวตั๋ว (ชื่อผู้ใช้) → QR → แถบบาร์โค้ด คั่นด้วยรอยฉีก */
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
      <div className="ticket-mid px-6 py-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-64" />
        {at && (
          <p className="mt-4 inline-block rounded-full bg-green-50 px-4 py-1.5 text-[13px] font-semibold text-green-700">
            ✓ เช็คอินแล้ว {at} น.
          </p>
        )}
      </div>
      <div className="ticket-bottom px-6 pb-6 pt-6 text-center">
        <div className="ticket-barcode" dangerouslySetInnerHTML={{ __html: barcodeSvg(code) }} aria-hidden />
        <p className="mt-2.5 font-mono text-[15px] font-bold tracking-[.3em]">{code}</p>
      </div>
    </div>
  );
}
