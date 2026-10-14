import BigLogo from "./BigLogo";
import PageBackground from "./PageBackground";

/** หน้าสำหรับผู้เข้าร่วม: พื้นส้ม โลโก้ หัวข้อ แล้วตามด้วยการ์ดเนื้อหา */
export default function CenterShell({
  title, subtitle, children,
}: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <PageBackground>
      <BigLogo size="md" />
      <h1 className="mt-6 text-center text-3xl font-extrabold leading-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-center text-white/90">{subtitle}</p>}
      <div className="mt-6 w-full text-ink">{children}</div>
    </PageBackground>
  );
}
