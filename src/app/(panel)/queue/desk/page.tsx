import { redirect } from "next/navigation";

export default function Page() {
  redirect("/queue?mode=advisor");
}
