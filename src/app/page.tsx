import { redirect } from "next/navigation";
import BigLogo from "@/components/BigLogo";
import { GoogleSignIn } from "@/components/GoogleButtons";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

/** ทางเข้าเดียวของผู้เข้าร่วม: ล็อกอิน Google → มีข้อมูล = My QR / ไม่มี = Register */
export default async function Home({ searchParams }: PageProps<"/">) {
  const me = await getMe();
  if (me) redirect(me.participant ? "/my" : "/register");

  const sp = await searchParams;
  return (
    <main className="bg-brand-gradient hero relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-10 text-center text-white">
      <div className="hero-grid" aria-hidden />
      <div className="hero-blob hero-blob-a" aria-hidden />
      <div className="hero-blob hero-blob-b" aria-hidden />
      <div className="hero-ring hero-ring-a" aria-hidden />
      <div className="hero-ring hero-ring-b" aria-hidden />

      <div className="relative flex w-full max-w-sm flex-col items-center">
        <BigLogo />
        <h1 className="mt-8 text-4xl font-extrabold leading-tight">CAMT Openhouse69</h1>

        <div className="card mt-8 w-full space-y-3 p-5 text-ink">
          {sp.error && <p className="text-sm font-bold text-red-600">เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่</p>}
          <GoogleSignIn />
        </div>
      </div>
    </main>
  );
}
