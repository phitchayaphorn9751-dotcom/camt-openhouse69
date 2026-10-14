import { redirect } from "next/navigation";
import CenterShell from "@/components/CenterShell";
import TicketCard from "@/components/TicketCard";
import { SignOut } from "@/components/GoogleButtons";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

export default async function MyTicketPage() {
  const me = await getMe();
  if (!me) redirect("/");
  if (!me.participant) redirect("/register");
  const p = me.participant;

  return (
    <CenterShell title="My QR Code" subtitle="แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน">
      <TicketCard code={p.code} name={p.name} school={p.school} checkedInAt={p.checkedInAt} />
      <p className="mt-3 text-center text-xs text-white/85">เข้าสู่ระบบเป็น {me.email}</p>
      <SignOut />
    </CenterShell>
  );
}
