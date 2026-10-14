import QRCode from "qrcode";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import { db } from "@/lib/db";
import { qrPayload } from "@/lib/code";

export const dynamic = "force-dynamic";

export default async function TicketPage({ params }: PageProps<"/ticket/[code]">) {
  const { code } = await params;
  if (!/^OH69-[A-Z0-9]{6}$/.test(code)) notFound();

  const { data: p } = await db()
    .from("participants")
    .select("name, school, source, checkins(checked_in_at)")
    .eq("code", code)
    .maybeSingle();
  if (!p) notFound();

  const qr = await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 640, errorCorrectionLevel: "M" });
  const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
  const at = c?.checked_in_at
    ? new Date(c.checked_in_at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;

  return (
    <Shell title="บัตรเข้างานของฉัน" subtitle="แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน">
      <div className="card p-5 text-center">
        {at ? (
          <div className="mb-4 rounded-2xl bg-green-50 py-3 font-bold text-green-700">✓ เช็คอินแล้วเมื่อ {at} น.</div>
        ) : (
          <div className="mb-4 rounded-2xl bg-orange-50 py-3 font-bold text-brand">รอเจ้าหน้าที่สแกนยืนยัน</div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`QR ${code}`} className="mx-auto aspect-square w-full max-w-72 rounded-xl" />
        <p className="mt-4 font-mono text-xl font-extrabold tracking-wider">{code}</p>
        <p className="mt-1 text-lg font-bold">{p.name}</p>
        {p.school && <p className="text-muted">{p.school}</p>}
        <p className="mt-4 text-xs text-muted">
          ปรับความสว่างหน้าจอให้สูงก่อนสแกน และแนะนำให้บันทึกภาพหน้าจอไว้เผื่อสัญญาณอินเทอร์เน็ตไม่ดี
        </p>
      </div>
    </Shell>
  );
}
