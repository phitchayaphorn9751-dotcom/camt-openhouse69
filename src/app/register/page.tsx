import { redirect } from "next/navigation";
import CenterShell from "@/components/CenterShell";
import RegisterForm from "@/components/RegisterForm";
import { SignOut } from "@/components/GoogleButtons";
import { db } from "@/lib/db";
import { getMe } from "@/lib/me";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const me = await getMe();
  if (!me) redirect("/");
  if (me.participant) redirect("/my");

  const { data: open } = await db().from("settings").select("value").eq("key", "walkin_open").maybeSingle();
  if (open && open.value === false) {
    return (
      <CenterShell title="ปิดรับลงทะเบียน" subtitle={`อีเมล ${me.email}`}>
        <div className="card p-5 text-center">
          <p>ไม่พบใบสมัครของอีเมลนี้ และขณะนี้ปิดรับลงทะเบียนหน้างาน หากสมัครล่วงหน้าไว้ด้วยอีเมลอื่น ให้ออกจากระบบแล้วเข้าใหม่ด้วยอีเมลนั้น หรือสอบถามเจ้าหน้าที่</p>
          <SignOut dark />
        </div>
      </CenterShell>
    );
  }

  return (
    <CenterShell title="ลงทะเบียน" subtitle="ไม่พบใบสมัครของอีเมลนี้ กรอกข้อมูลเพื่อรับ QR Code">
      <RegisterForm email={me.email} />
      <SignOut />
    </CenterShell>
  );
}
