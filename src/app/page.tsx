import { redirect } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/Shell";
import { GoogleSignIn } from "@/components/GoogleButtons";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

/** ทางเข้าเดียวของผู้เข้าร่วม: ล็อกอิน Google → มีข้อมูล = My QR / ไม่มี = Register */
export default async function Home({ searchParams }: PageProps<"/">) {
  const me = await getMe();
  if (me) redirect(me.participant ? "/my" : "/register");

  const sp = await searchParams;
  return (
    <Shell title="CAMT Openhouse69" subtitle="เข้าสู่ระบบด้วย Gmail เพื่อดู QR Code หรือลงทะเบียน">
      <div className="card space-y-4 p-5">
        {sp.error && <p className="text-center text-sm font-bold text-red-600">เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่</p>}
        <GoogleSignIn />
        <p className="text-center text-sm text-muted">
          สมัครล่วงหน้าไว้แล้ว ให้ใช้ Gmail เดียวกับที่กรอกในใบสมัคร ถ้ายังไม่ได้สมัคร ระบบจะพาไปลงทะเบียนต่อ
        </p>
        <Link href="/login" className="block pt-1 text-center text-sm font-bold text-muted underline">
          เจ้าหน้าที่เข้าสู่ระบบ
        </Link>
      </div>
    </Shell>
  );
}
