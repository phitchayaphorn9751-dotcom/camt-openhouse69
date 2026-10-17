import Link from "next/link";

/** การ์ดแจ้งว่าเมนูนี้ยังใช้ไม่ได้ พร้อมบอกว่าต้องทำอะไรก่อน */
export default function LockedCard({ title, text, href, cta, icon = "🔒" }: { title: string; text: string; href?: string; cta?: string; icon?: string }) {
  return (
    <section className="card p-6 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-page text-3xl">{icon}</div>
      <h2 className="mt-3 text-lg font-bold">{title}</h2>
      <p className="mt-1 text-[0.875rem] text-muted">{text}</p>
      {href && cta && <Link href={href} className="btn mt-4 w-full">{cta}</Link>}
    </section>
  );
}
