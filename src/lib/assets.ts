import fs from "node:fs";
import path from "node:path";

/** หาไฟล์รูปใน public/ ตามชื่อ (banner / poster / logo) คืน URL หรือ null ถ้าไม่มีไฟล์ */
export function findAsset(name: string): string | null {
  for (const ext of ["webp", "jpg", "jpeg", "png", "svg"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", `${name}.${ext}`))) return `/${name}.${ext}`;
  }
  return null;
}
