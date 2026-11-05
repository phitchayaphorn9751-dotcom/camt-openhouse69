import PageBackground from "./PageBackground";
import Brand from "./shell/Brand";
import LangToggle from "./shell/LangToggle";
import ThemeToggle from "./shell/ThemeToggle";
import AccountMenu from "./AccountMenu";

/** หน้าสำหรับผู้เข้าร่วมก่อนมีตั๋ว (ล็อกอิน/ลงทะเบียน): หัวเว็บเดียวกับทั้งระบบ → หัวข้อ → เนื้อหา */
export default function CenterShell({
  title, subtitle, children, account, showLogo = true, nav,
}: { title?: string; subtitle?: string; children: React.ReactNode; account?: { email: string }; showLogo?: boolean; nav?: React.ReactNode }) {
  return (
    <PageBackground
      top={
        <header className="absolute inset-x-0 top-0 z-20 flex h-16 items-center justify-between px-4 md:px-8" style={{ paddingTop: "env(safe-area-inset-top)" }}>
          <Brand href="/" />
          <div className="flex items-center gap-2.5">
            <LangToggle />
            <ThemeToggle />
            {account && <AccountMenu email={account.email} />}
          </div>
        </header>
      }
    >
      {showLogo && title && <div className="sr-only">CAMT Nextopia</div>}
      {title && <h1 className="text-center text-[2rem] font-extrabold leading-tight tracking-tight">{title}</h1>}
      {subtitle && <p className="mt-1.5 text-center text-[0.9375rem] text-muted">{subtitle}</p>}
      <div className={`${title || subtitle ? "mt-6" : ""} w-full`}>{children}</div>
      {nav && <div className="h-28" aria-hidden />}
      {nav}
    </PageBackground>
  );
}
