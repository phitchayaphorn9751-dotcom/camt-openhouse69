import { redirect } from "next/navigation";
import BigLogo from "@/components/BigLogo";
import PageBackground from "@/components/PageBackground";
import { GoogleSignIn } from "@/components/GoogleButtons";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

/** ทางเข้าเดียวของผู้เข้าร่วม: ล็อกอิน Google → มีข้อมูล = My QR / ไม่มี = Register */
export default async function Home({ searchParams }: PageProps<"/">) {
  const me = await getMe();
  if (me) redirect(me.participant ? "/my" : "/register");

  const sp = await searchParams;
  return (
    <PageBackground>
      <BigLogo />
      <h1 className="mt-8 text-center text-4xl font-extrabold leading-tight">CAMT Nextopia</h1>
      <div className="card mt-8 w-full space-y-3 p-5">
        {sp.error && <p className="text-center text-sm font-bold text-red-600">เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่</p>}
        {sp.reason && <p className="break-words text-center text-[11px] text-muted">({sp.reason})</p>}
        <GoogleSignIn />
      </div>
    </PageBackground>
  );
}
