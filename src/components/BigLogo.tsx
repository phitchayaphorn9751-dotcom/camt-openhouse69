import fs from "node:fs";
import path from "node:path";

const EXTS = ["svg", "png", "webp", "jpg"];

/** โลโก้ใหญ่หน้าแรก: วางไฟล์ public/logo.(svg|png|webp|jpg) แล้วจะแสดงเองโดยไม่ต้องแก้โค้ด */
export default function BigLogo() {
  const ext = EXTS.find((e) => fs.existsSync(path.join(process.cwd(), "public", `logo.${e}`)));
  if (ext) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/logo.${ext}`} alt="CAMT Openhouse69" className="h-40 w-auto max-w-full object-contain drop-shadow-lg" />;
  }
  return (
    <div className="grid h-40 w-40 place-items-center rounded-[2rem] border-2 border-dashed border-white/70 text-2xl font-extrabold tracking-widest text-white/90">
      LOGO
    </div>
  );
}
