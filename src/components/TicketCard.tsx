import QRCode from "qrcode";
import { qrPayload } from "@/lib/code";

/** การ์ดบัตรเข้างาน: QR + ชื่อผู้ถือ + สถานะเช็คอิน (ใช้ร่วมกันทั้ง /my และ /ticket) */
export default async function TicketCard({
  code, name, school, checkedInAt,
}: { code: string; name: string; school: string | null; checkedInAt: string | null }) {
  const qr = await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 640, errorCorrectionLevel: "M" });
  const at = checkedInAt
    ? new Date(checkedInAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;
  return (
    <div className="card p-5 text-center">
      {at ? (
        <div className="mb-4 rounded-2xl bg-green-50 py-3 font-bold text-green-700">✓ เช็คอินแล้วเมื่อ {at} น.</div>
      ) : (
        <div className="mb-4 rounded-2xl bg-orange-50 py-3 font-bold text-brand">รอเจ้าหน้าที่สแกนยืนยัน</div>
      )}
      <p className="text-2xl font-extrabold leading-tight">{name}</p>
      {school && <p className="text-muted">{school}</p>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt={`QR ${code}`} className="mx-auto mt-4 aspect-square w-full max-w-72 rounded-xl" />
      <p className="mt-3 font-mono text-xl font-extrabold tracking-wider">{code}</p>
      <p className="mt-4 text-xs text-muted">
        ปรับความสว่างหน้าจอให้สูงก่อนสแกน และแนะนำให้บันทึกภาพหน้าจอไว้เผื่อสัญญาณอินเทอร์เน็ตไม่ดี
      </p>
    </div>
  );
}
