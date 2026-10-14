import { Suspense } from "react";
import CenterShell from "@/components/CenterShell";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <CenterShell title="เข้าสู่ระบบ" subtitle="สำหรับเจ้าหน้าที่และผู้ดูแล">
      <Suspense><LoginForm /></Suspense>
    </CenterShell>
  );
}
