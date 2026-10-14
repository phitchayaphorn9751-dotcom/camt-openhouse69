import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import TicketCard from "@/components/TicketCard";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** ลิงก์บัตรหลังลงทะเบียน Walk-in เสร็จ (เปิดจากรหัสโดยตรง) */
export default async function TicketPage({ params }: PageProps<"/ticket/[code]">) {
  const { code } = await params;
  if (!/^OH69-[A-Z0-9]{6}$/.test(code)) notFound();

  const { data: p } = await db()
    .from("participants")
    .select("name, school, checkins(checked_in_at)")
    .eq("code", code)
    .maybeSingle();
  if (!p) notFound();
  const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;

  return (
    <Shell title="บัตรเข้างานของฉัน" subtitle="แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน">
      <TicketCard code={code} name={p.name} school={p.school} checkedInAt={c?.checked_in_at ?? null} />
    </Shell>
  );
}
