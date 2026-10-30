import AdminNav from "./AdminNav";
import BigLogo from "../BigLogo";
import Icon, { type IconName } from "./Icon";
import PanelTopBar from "./PanelTopBar";

/**
 * โครงหน้าแอดมิน/สตาฟ (ใช้ใน layout ของกลุ่มหน้า (panel)): Sidebar ขาวซ้าย / bottom bar มือถือ + Top bar
 * โครงนี้ค้างอยู่ตลอดเมื่อสลับเมนู มีแค่เนื้อหาที่เปลี่ยน จึงสลับหน้าได้ทันที
 */
export function AdminFrame({ role, children }: { role: "admin" | "staff" | "advisor" | "caller"; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#f7f8fb] lg:flex">
      <AdminNav logo={<BigLogo size="sm" onLight />} role={role} />
      <div className="min-w-0 flex-1">
        <PanelTopBar role={role} />
        <main className="mx-auto w-full max-w-7xl space-y-4 px-4 pb-36 pt-4 md:space-y-5 md:px-8 md:pt-7 lg:pb-8">{children}</main>
      </div>
    </div>
  );
}

/** หัวของแต่ละหน้า: ไอคอน ชื่อ คำอธิบาย และปุ่มด้านขวา */
export function PageHeader({ title, subtitle, icon = "chart", actions }: { title: string; subtitle?: string; icon?: IconName; actions?: React.ReactNode }) {
  return (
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
  );
}
