import { findAsset } from "@/lib/assets";

/** แบนเนอร์/โปสเตอร์งาน: วางไฟล์ public/banner.(jpg|png|webp) หรือ public/poster.(...) แล้วแสดงเอง */
export default function EventImage({ name, link = false }: { name: "banner" | "poster"; link?: boolean }) {
  const src = findAsset(name);
  if (!src) {
    if (process.env.NODE_ENV === "production") return null;
    return (
      <div className="rounded-2xl border-2 border-dashed border-white/70 px-4 py-8 text-center text-[13px] font-semibold text-white/90">
        {name === "banner" ? "แบนเนอร์โปสเตอร์งาน" : "โปสเตอร์งาน"} — วางไฟล์ public/{name}.jpg
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={src} alt={name === "banner" ? "แบนเนอร์งาน CAMT Nextopia" : "โปสเตอร์งาน CAMT Nextopia"} className="w-full rounded-2xl shadow-lg" />;
  return link ? <a href={src} target="_blank" rel="noreferrer">{img}</a> : img;
}
