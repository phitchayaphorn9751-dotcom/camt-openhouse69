import Link from "next/link";
import Shell from "@/components/Shell";
import TicketCard from "@/components/TicketCard";
import { GoogleSignIn, SignOut } from "@/components/GoogleButtons";
import { authClient } from "@/lib/supabase-server";
import { db } from "@/lib/db";
import { emailKey } from "@/lib/email";

export const dynamic = "force-dynamic";

export default async function MyTicketPage({ searchParams }: PageProps<"/my">) {
  const sp = await searchParams;
  const { data: { user } } = await (await authClient()).auth.getUser();

  if (!user?.email) {
    return (
      <Shell title="บัตรเข้างานของฉัน" subtitle="เข้าสู่ระบบด้วยอีเมลที่ใช้สมัคร เพื่อดู QR Code ของคุณ">
        <div className="card space-y-4 p-5">
          {sp.error && <p className="text-center text-sm font-bold text-red-600">เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่</p>}
          <GoogleSignIn />
          <p className="text-center text-sm text-muted">ใช้บัญชี Gmail เดียวกับที่กรอกในใบสมัคร</p>
        </div>
      </Shell>
    );
  }

  const email = user.email.toLowerCase();
  const { data: p } = await db()
    .from("participants")
    .select("code, name, school, checkins(checked_in_at)")
    .eq("email_key", emailKey(email))
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!p) {
    return (
      <Shell title="ไม่พบการลงทะเบียน" subtitle={`อีเมล ${email}`}>
        <div className="card p-5 text-center">
          <p>ไม่พบใบสมัครที่ใช้อีเมลนี้ กรุณาตรวจสอบว่าใช้บัญชีเดียวกับที่สมัคร หรือหากยังไม่ได้สมัคร สามารถลงทะเบียนหน้างานได้</p>
          <Link href={`/register?email=${encodeURIComponent(email)}`} className="btn mt-4 w-full">ลงทะเบียนหน้างาน</Link>
          <SignOut />
        </div>
      </Shell>
    );
  }

  const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
  return (
    <Shell title="บัตรเข้างานของฉัน" subtitle="แสดง QR นี้ให้เจ้าหน้าที่สแกนที่จุดลงทะเบียน">
      <TicketCard code={p.code} name={p.name} school={p.school} checkedInAt={c?.checked_in_at ?? null} />
      <p className="mt-3 text-center text-xs text-muted">เข้าสู่ระบบเป็น {email}</p>
      <SignOut />
    </Shell>
  );
}
