import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
import { GoogleSignIn } from "@/components/GoogleButtons";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

/** ทางเข้าเดียวของผู้เข้าร่วม: ล็อกอิน Google → มีข้อมูล = My QR / ไม่มี = Register */
export default async function Home({ searchParams }: PageProps<"/">) {
  const me = await getMe();
  if (me) redirect(me.participant ? "/my" : "/register");

  const sp = await searchParams;
  return (
    <main className="bg-brand-gradient flex min-h-dvh flex-col items-center justify-center px-6 py-10 text-center text-white">
      <div className="flex w-full max-w-sm flex-col items-center">
        <Logo light />
        <h1 className="mt-10 text-4xl font-extrabold leading-tight">CAMT Openhouse69</h1>
        <p className="mt-2 text-white/90">เข้าสู่ระบบด้วย Gmail เพื่อดู QR Code หรือลงทะเบียน</p>

        <div className="card mt-8 w-full space-y-4 p-5 text-ink">
          {sp.error && <p className="text-sm font-bold text-red-600">เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่</p>}
          <GoogleSignIn />
          <p className="text-sm text-muted">
            สมัครล่วงหน้าไว้แล้ว ให้ใช้ Gmail เดียวกับที่กรอกในใบสมัคร ถ้ายังไม่ได้สมัคร ระบบจะพาไปลงทะเบียนต่อ
          </p>
        </div>
      </div>
    </main>
  );
}
