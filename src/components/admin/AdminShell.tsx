import AdminNav from "./AdminNav";
import BigLogo from "../BigLogo";
import Icon, { type IconName } from "./Icon";

/**
 * โครงหน้าแอดมิน: Sidebar ขาวซ้าย + Top bar (breadcrumb) + การ์ดหัวหน้า (ไอคอน ชื่อ คำอธิบาย ปุ่มด้านขวา)
 */
export default function AdminShell({
  role = "admin", title, subtitle, icon = "chart", actions, children,
}: { role?: "admin" | "staff"; title: string; subtitle?: string; icon?: IconName; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#f7f8fb] lg:flex">
      <AdminNav logo={<BigLogo size="sm" onLight />} role={role} />
      <div className="min-w-0 flex-1">
        {/* Top bar เดสก์ท็อป: breadcrumb */}
        <div className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-line bg-white/90 px-8 backdrop-blur lg:flex">
          <div className="flex items-center gap-2 text-[0.9375rem]">
            <Icon name="shield" size={18} className="text-brand" />
            <span className="font-semibold">{role === "admin" ? "Admin" : "Staff"}</span>
            <span className="text-muted">/</span>
            <span className="font-semibold text-brand">{title}</span>
          </div>
          <div className="rounded-xl border border-line bg-white px-4 py-2 text-[0.875rem] font-semibold">CAMT Nextopia</div>
        </div>

        <main className="mx-auto w-full max-w-7xl space-y-4 px-4 pb-36 pt-4 md:space-y-5 md:px-8 md:pt-7 lg:pb-8">
          <section className="flex flex-wrap items-center justify-between gap-3 py-0.5 md:gap-4 md:py-1">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="bg-brand-gradient grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-orange-500/25 md:h-12 md:w-12">
                <Icon name={icon} size={22} />
              </div>
              <div>
                <h1 className="text-xl font-extrabold leading-tight text-brand md:text-2xl">{title}</h1>
                {subtitle && <p className="text-[0.8125rem] text-muted md:text-[0.875rem]">{subtitle}</p>}
              </div>
            </div>
            {actions}
          </section>
          {children}
        </main>
      </div>
    </div>
  );
}
