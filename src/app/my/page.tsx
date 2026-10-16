import { redirect } from "next/navigation";
import HomeView from "@/components/HomeView";
import { getMe } from "@/lib/me";
import { getSurvey } from "@/lib/survey-server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const me = await getMe();
  if (!me) redirect("/");
  if (!me.participant) redirect("/register");
  return <HomeView email={me.email} p={me.participant} survey={await getSurvey()} />;
}
