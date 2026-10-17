import { findAsset } from "@/lib/assets";

/** แบนเนอร์/โปสเตอร์งาน: วางไฟล์ public/banner.(jpg|png|webp) หรือ public/poster.(...) แล้วแสดงเอง */
export default function EventImage({ name, link = false, bleed = false }: { name: "banner" | "poster"; link?: boolean; bleed?: boolean }) {
  const src = findAsset(name);
  if (!src) {
    if (process.env.NODE_ENV === "production") return null;
    return (
      <div className={`border-2 border-dashed border-slate-600 bg-slate-900/60 px-4 py-8 text-center text-[13px] font-semibold text-slate-400 ${bleed ? "" : "rounded-2xl"}`}>
        {name === "banner" ? "แบนเนอร์โปสเตอร์งาน" : "โปสเตอร์งาน"} — วางไฟล์ public/{name}.jpg
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={src} alt={name === "banner" ? "แบนเนอร์งาน CAMT Nextopia" : "โปสเตอร์งาน CAMT Nextopia"} className={bleed ? "block w-full" : "w-full rounded-2xl shadow-lg"} />;
  const body = link ? <a href={src} target="_blank" rel="noreferrer">{img}</a> : img;
  if (!bleed) return body;
  // ภาพเต็มความกว้าง: ไล่เฉดขอบล่างให้กลืนกับพื้นหลังมืด
  return (
    <div style={{ position: "relative" }}>
      {body}
      <div aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 72, background: "linear-gradient(to bottom, rgba(7,11,25,0), #070B19)", pointerEvents: "none" }} />
    </div>
  );
}
