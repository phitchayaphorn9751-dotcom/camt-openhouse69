import TopBar from "@/components/shell/TopBar";
import AdminNav from "./AdminNav";
import Icon, { type IconName } from "./Icon";
import { ROLE_LABEL, navFor, type PanelRole } from "./nav-items";

/**
 * โครงหน้าเจ้าหน้าที่/แอดมิน (ใช้ใน layout ของกลุ่มหน้า (panel)): หัวเว็บเดียวกับหน้าน้อง + เมนูแคปซูลบนเดสก์ท็อป / แถบลอยด้านล่างบนมือถือ
 * โครงนี้ค้างอยู่ตลอดเมื่อสลับเมนู มีแค่เนื้อหาที่เปลี่ยน จึงสลับหน้าได้ทันที
 */
export function AdminFrame({ role, children }: { role: PanelRole; children: React.ReactNode }) {
  const items = navFor(role);
  return (
    <div className="min-h-dvh">
      <TopBar items={items} who={ROLE_LABEL[role]} sub="CAMT Nextopia · เจ้าหน้าที่" kind="staff" />
      <main className="mx-auto w-full max-w-7xl space-y-4 px-4 pb-36 pt-5 md:space-y-5 md:px-8 md:pt-7 lg:pb-10">{children}</main>
      <AdminNav items={items} />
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
          <h1 className="text-xl font-extrabold leading-tight text-ink md:text-2xl">{title}</h1>
          {subtitle && <p className="text-[0.8125rem] text-muted md:text-[0.875rem]">{subtitle}</p>}
        </div>
      </div>
      {actions}
    </section>
  );
}
