import Link from "next/link";
import Shell from "@/components/Shell";

export default function Home() {
  return (
    <Shell title="CAMT Openhouse69" subtitle="ยินดีต้อนรับสู่งานเปิดบ้าน">
      <div className="card space-y-3 p-5">
        <Link href="/my" className="btn w-full">ดู QR Code ของฉัน</Link>
        <Link href="/register" className="btn btn-ghost w-full">ลงทะเบียนหน้างาน (Walk-in)</Link>
        <Link href="/login" className="block pt-1 text-center text-sm font-bold text-muted underline">เจ้าหน้าที่เข้าสู่ระบบ</Link>
        <p className="pt-2 text-center text-sm text-muted">
          สมัครล่วงหน้าแล้ว? เข้าสู่ระบบด้วย Gmail ที่ใช้สมัครเพื่อดู QR Code
        </p>
      </div>
    </Shell>
  );
}
