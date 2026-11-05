import { redirect } from "next/navigation";
import CenterShell from "@/components/CenterShell";
import { GoogleSignIn } from "@/components/GoogleButtons";
import { getT } from "@/lib/i18n-server";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

/** ทางเข้าเดียวของผู้เข้าร่วม: ล็อกอิน Google → มีข้อมูล = My QR / ไม่มี = Register */
export default async function Home({ searchParams }: PageProps<"/">) {
  const [me, sp, t] = await Promise.all([getMe(), searchParams, getT()]);
  // ปลายทางหลังล็อกอิน (เช่น สแกน QR แบบประเมินที่หน้างาน = /survey) รับเฉพาะ path ภายในเว็บ
  const raw = typeof sp.next === "string" ? sp.next : "/";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  if (me) redirect(me.participant ? (next === "/" ? "/my" : next) : "/register");

  return (
    <CenterShell>
      <h1 className="text-center text-[2.25rem] font-extrabold leading-tight tracking-tight"><span className="text-chrome">CAMT Nextopia</span></h1>
      <p className="tagline-tech mt-2 text-center text-[0.75rem]">Design Your Future</p>
      <p className="mt-1.5 text-center text-[0.9375rem] font-semibold text-body">{t("12–13 พ.ย. 2569")}</p>
      <div className="card mt-6 w-full space-y-3 p-5">
        {sp.error && <p className="text-center text-sm font-bold text-red-600">{t("เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่")}</p>}
        {sp.reason && <p className="break-words text-center text-[0.8125rem] text-muted">({sp.reason})</p>}
        <GoogleSignIn next={next} />
        <p className="text-center text-[0.8125rem] text-muted">{t("เข้าสู่ระบบด้วยบัญชี Google ที่ใช้สมัครงาน เพื่อดูตั๋ว QR ของคุณ")}</p>
      </div>
    </CenterShell>
  );
}
