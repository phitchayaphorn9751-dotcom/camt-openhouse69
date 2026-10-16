import { redirect } from "next/navigation";
import CenterShell from "@/components/CenterShell";
import TicketCard from "@/components/TicketCard";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

export default async function MyTicketPage() {
  const me = await getMe();
  if (!me) redirect("/");
  if (!me.participant) redirect("/register");
  const p = me.participant;

  return (
    <CenterShell title="My QR Code" subtitle="แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน" account={{ email: me.email }} showLogo={false}>
      <TicketCard code={p.code} name={p.name} school={p.school} slot={p.slot} checkedInAt={p.checkedInAt} />
    </CenterShell>
  );
}
