import Link from "next/link";
import Logo from "./Logo";

/** หัวหน้าสีส้มไล่เฉด + เนื้อหาการ์ดทับ เหมาะกับมือถือ */
export default function Shell({
  title, subtitle, children, nav,
}: { title: string; subtitle?: string; children: React.ReactNode; nav?: "staff" | "admin" }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-brand-gradient px-5 pb-16 pt-5 text-white">
        <div className="mx-auto w-full max-w-xl">
          <Logo light />
          <h1 className="mt-6 text-3xl font-extrabold leading-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-white/90">{subtitle}</p>}
        </div>
      </header>
      <main className="mx-auto -mt-10 w-full max-w-xl flex-1 px-4 pb-28">{children}</main>
      {nav && <BottomNav kind={nav} />}
    </div>
  );
}

function BottomNav({ kind }: { kind: "staff" | "admin" }) {
  const items =
    kind === "staff"
      ? [{ href: "/scan", label: "สแกน" }, { href: "/search", label: "ค้นหา" }]
      : [{ href: "/admin", label: "ภาพรวม" }, { href: "/scan", label: "สแกน" }, { href: "/search", label: "ค้นหา" }];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-xl">
        {items.map((i) => (
          <Link key={i.href} href={i.href} className="flex-1 py-4 text-center text-sm font-bold text-ink active:bg-page">
            {i.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
