import { redirect } from "next/navigation";
import CenterShell from "@/components/CenterShell";
import RegisterForm from "@/components/RegisterForm";
import { db } from "@/lib/db";
import { getT } from "@/lib/i18n-server";
import { getMe } from "@/lib/me";
import { PROVINCES } from "@/lib/provinces";
import { authClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const [me, t] = await Promise.all([getMe(), getT()]);
  if (!me) redirect("/");
  if (me.participant) redirect("/my");

  const { data: open } = await db().from("settings").select("value").eq("key", "walkin_open").maybeSingle();
  if (open && open.value === false) {
    return (
      <CenterShell title={t("ปิดรับลงทะเบียน")} account={{ email: me.email }}>
        <div className="card p-5 text-center">
          <p>{t("ไม่พบใบสมัครของอีเมลนี้ และขณะนี้ปิดรับลงทะเบียนหน้างาน หากสมัครล่วงหน้าไว้ด้วยอีเมลอื่น ให้ออกจากระบบแล้วเข้าใหม่ด้วยอีเมลนั้น หรือสอบถามเจ้าหน้าที่")}</p>
        </div>
      </CenterShell>
    );
  }

  const { data: claims } = await (await authClient()).auth.getClaims();
  const g = claims?.claims as { name?: string; user_metadata?: { full_name?: string; name?: string } } | undefined;
  const googleName = g?.user_metadata?.full_name ?? g?.user_metadata?.name ?? g?.name ?? "";

  return (
    <CenterShell title={t("ลงทะเบียน")} subtitle={t("ไม่พบใบสมัครของอีเมลนี้ กรอกข้อมูลเพียง 3 ขั้นตอนเพื่อรับ QR Code")} account={{ email: me.email }}>
      <RegisterForm email={me.email} provinces={PROVINCES} googleName={googleName} />
    </CenterShell>
  );
}
