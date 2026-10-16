import fs from "node:fs";
import path from "node:path";

const EXTS = ["svg", "png", "webp", "jpg"];

/** โลโก้: วางไฟล์ public/logo.(svg|png|webp|jpg) แล้วจะแสดงเองโดยไม่ต้องแก้โค้ด */
export default function BigLogo({ size = "lg" }: { size?: "lg" | "md" | "sm" }) {
  const ext = EXTS.find((e) => fs.existsSync(path.join(process.cwd(), "public", `logo.${e}`)));
  const h = size === "lg" ? "h-40" : size === "md" ? "h-24" : "h-12";
  if (ext) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/logo.${ext}`} alt="CAMT Openhouse69" className={`${h} w-auto max-w-full object-contain drop-shadow-lg`} />;
  }
  return (
    <div className={`grid ${h} ${size === "lg" ? "w-40 rounded-[2rem] text-2xl" : size === "md" ? "w-24 rounded-3xl text-base" : "w-12 rounded-xl text-[10px]"} place-items-center border-2 border-dashed border-white/70 font-extrabold tracking-widest text-white/90`}>
      LOGO
    </div>
  );
}
