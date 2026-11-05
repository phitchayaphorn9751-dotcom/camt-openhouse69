import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import LiveRefresh from "@/components/LiveRefresh";
import TopBar, { type NavItem } from "@/components/shell/TopBar";
import { getT } from "@/lib/i18n-server";
import type { Me } from "@/lib/me";
import type { Survey } from "@/lib/survey";

type P = NonNullable<NonNullable<Me>["participant"]>;

/**
 * โครงหน้าของผู้เข้าร่วม: หัวเว็บเดียวกับหน้าแอดมิน (TopBar) → หัวข้อ → เนื้อหา
 * ใส่ aside เพื่อให้มีคอลัมน์ขวา (เดสก์ท็อป) เช่นบัตรประจำตัว QR
 */
export default async function ParticipantPage({
  email, p, title, subtitle, back, aside, profile, children,
}: { email: string; p: P; survey?: Survey; title?: React.ReactNode; subtitle?: string; hero?: React.ReactNode; back?: boolean; aside?: React.ReactNode; profile?: React.ReactNode; children: React.ReactNode }) {
  const checkedIn = !!p.checkedInAt;
  const t = await getT();
  const ITEMS: NavItem[] = [
    { href: "/my", label: t("ตั๋วของฉัน"), short: t("ตั๋วของฉัน"), icon: "ticket", exact: true },
    { href: "/my/scan", label: t("สแกน"), short: t("สแกน"), icon: "scan", match: "/my/scan" },
  ];
  return (
    <div className="min-h-dvh">
      <TopBar kind="participant" who={p.name} sub={email} brandHref="/my" />
      <main className="mx-auto w-full max-w-6xl px-4 pb-36 pt-6 md:px-8 md:pt-10">
        {back && <Link href="/my" className="mb-3 inline-flex items-center gap-1 text-[0.875rem] font-semibold text-brand">← {t("กลับไปตั๋วของฉัน")}</Link>}
        {profile && <div className="mb-6 md:mb-8">{profile}</div>}
        {(title || subtitle) && (
          <div className="mb-5 md:mb-7">
            {title && <h1 className="text-[2rem] font-extrabold leading-tight tracking-tight md:text-[3rem]">{title}</h1>}
            {subtitle && <p className="mt-1.5 text-[0.9375rem] leading-snug text-muted md:text-[1.0625rem]">{subtitle}</p>}
          </div>
        )}
        <LiveRefresh active={!checkedIn} />
        {aside ? (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
            <div className="min-w-0">{children}</div>
            <aside className="hidden lg:sticky lg:top-24 lg:block">{aside}</aside>
          </div>
        ) : <div className="mx-auto w-full max-w-2xl">{children}</div>}
      </main>
      <AdminNav items={ITEMS} always />
    </div>
  );
}
