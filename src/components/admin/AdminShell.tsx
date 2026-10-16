import AdminNav from "./AdminNav";
import BigLogo from "../BigLogo";

/** โครงหน้าแอดมิน: Sidebar ซ้าย (เดสก์ท็อป) + พื้นที่เนื้อหา */
export default function AdminShell({
  title, subtitle, actions, children,
}: { title: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-page lg:flex">
      <AdminNav logo={<BigLogo size="sm" />} />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold leading-tight text-ink md:text-3xl">{title}</h1>
              {subtitle && <p className="mt-1 text-[14px] text-muted">{subtitle}</p>}
            </div>
            {actions}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
