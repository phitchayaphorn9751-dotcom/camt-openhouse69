import Link from "next/link";
import Shell from "@/components/Shell";

export default function Home() {
  return (
    <Shell title="CAMT Openhouse69" subtitle="ยินดีต้อนรับสู่งานเปิดบ้าน">
      <div className="card space-y-3 p-5">
        <Link href="/register" className="btn w-full">ลงทะเบียนหน้างาน (Walk-in)</Link>
        <Link href="/login" className="btn btn-ghost w-full">เจ้าหน้าที่เข้าสู่ระบบ</Link>
        <p className="pt-2 text-center text-sm text-muted">
          สมัครล่วงหน้าแล้ว? ตรวจสอบอีเมลเพื่อรับ QR Code ของคุณ
        </p>
      </div>
    </Shell>
  );
}
