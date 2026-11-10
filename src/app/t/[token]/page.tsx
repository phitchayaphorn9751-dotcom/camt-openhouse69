import type { Metadata } from "next";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import DigitalId from "@/components/DigitalId";
import ProfileHeader from "@/components/ProfileHeader";
import { qrPayload, verifyPayload } from "@/lib/code";
import { db } from "@/lib/db";
import { slotDisplay } from "@/lib/slot";
import { getLang } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "บัตรเข้างาน · CAMT Nextopia", robots: { index: false, follow: false } };

/** บัตรส่วนตัวของผู้เข้าร่วม 1 คน เปิดจากลิงก์ในอีเมลได้เลยโดยไม่ต้องล็อกอิน (ลิงก์เซ็นกำกับ ปลอมไม่ได้) */
export default async function TicketPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const code = verifyPayload(decodeURIComponent(token));
  if (!code) notFound();
  const { data: p } = await db().from("participants").select("code, name, school, extra, checkins(checked_in_at)").eq("code", code).maybeSingle();
  if (!p) notFound();
  const x = (p.extra ?? {}) as { slot?: string; slotKey?: string; level?: string; grade?: string; interests?: string[] };
  const lang = await getLang();
  const checkedIn = Array.isArray(p.checkins) ? p.checkins.length > 0 : !!p.checkins;
  const qr = await QRCode.toDataURL(qrPayload(p.code), { margin: 1, width: 720, errorCorrectionLevel: "M" });
  return (
    <main className="mx-auto w-full max-w-md space-y-3 px-4 py-6">
      <ProfileHeader code={p.code} name={p.name} school={p.school} level={x.level ?? null} grade={x.grade ?? null} slot={x.slot ? slotDisplay(x.slot, x.slotKey, lang) : null} branch={x.interests?.[0]} />
      <DigitalId code={p.code} qr={qr} checkedIn={checkedIn} />
    </main>
  );
}
