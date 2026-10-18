import { redirect } from "next/navigation";
import BigLogo from "@/components/BigLogo";
import PageBackground from "@/components/PageBackground";
import { GoogleSignIn } from "@/components/GoogleButtons";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

/** ทางเข้าเดียวของผู้เข้าร่วม: ล็อกอิน Google → มีข้อมูล = My QR / ไม่มี = Register */
export default async function Home({ searchParams }: PageProps<"/">) {
  const [me, sp] = await Promise.all([getMe(), searchParams]);
  // ปลายทางหลังล็อกอิน (เช่น สแกน QR แบบประเมินที่หน้างาน = /survey) รับเฉพาะ path ภายในเว็บ
  const raw = typeof sp.next === "string" ? sp.next : "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  if (me) redirect(me.participant ? (next === "/" ? "/my" : next) : "/register");

  return (
    <PageBackground>
      <BigLogo />
      <h1 className="mt-8 text-center text-4xl font-extrabold leading-tight">CAMT Nextopia</h1>
      <div className="card mt-8 w-full space-y-3 p-5">
        {sp.error && <p className="text-center text-sm font-bold text-red-600">เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่</p>}
        {sp.reason && <p className="break-words text-center text-[0.8125rem] text-muted">({sp.reason})</p>}
        <GoogleSignIn next={next} />
      </div>
    </PageBackground>
  );
}
