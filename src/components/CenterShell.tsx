import AccountMenu from "./AccountMenu";
import BigLogo from "./BigLogo";
import PageBackground from "./PageBackground";

/** หน้าสำหรับผู้เข้าร่วม: พื้นส้ม (โลโก้) หัวข้อ แล้วตามด้วยเนื้อหา — ใส่ account เพื่อแสดง Top bar พร้อมเมนูออกจากระบบ */
export default function CenterShell({
  title, subtitle, children, account, showLogo = true, nav,
}: { title?: string; subtitle?: string; children: React.ReactNode; account?: { email: string }; showLogo?: boolean; nav?: React.ReactNode }) {
  return (
    <PageBackground top={account ? <AccountMenu email={account.email} /> : undefined}>
      {showLogo && <div className="mb-6"><BigLogo size="md" /></div>}
      {title && <h1 className="text-center text-3xl font-extrabold leading-tight">{title}</h1>}
      {subtitle && <p className="mt-1 text-center text-white/90">{subtitle}</p>}
      <div className={`${title || subtitle ? "mt-6" : ""} w-full text-ink`}>{children}</div>
      {nav && <div className="h-28" aria-hidden />}
      {nav}
    </PageBackground>
  );
}
