import { redirect } from "next/navigation";
import QueueHub, { type Mode } from "@/components/queue/QueueHub";
import { getRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
const MODES: Mode[] = ["student", "advisor", "caller", "setup", "report"];

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const role = await getRole();
  if (!role) redirect("/login?next=/queue");
  if (role === "staff") redirect("/scan");
  if (role === "prize") redirect("/prize");
  const { mode } = await searchParams;
  if (role !== "admin") {
    if (mode !== role) redirect(`/queue?mode=${role}`);
    return <QueueHub role={role} initialMode={role} />;
  }
  const initial = MODES.find((m) => m === mode) ?? "student";
  return <QueueHub role="admin" initialMode={initial} />;
}
