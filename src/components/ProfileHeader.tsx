import { getT } from "@/lib/i18n-server";
import CartoonAvatar from "./CartoonAvatar";

/** "ระดับชั้น" ที่อ่านง่าย: ม.5 / ป.6 / ปวช.2 แสดงตรง ๆ ส่วน "ปีที่ N" ต่อท้ายด้วยระดับ เช่น ปริญญาตรี ปีที่ 2 */
export function gradeLabel(level: string | null, grade: string | null, t: (s: string) => string = (s) => s): string {
  if (grade && level && /^ปี/.test(grade)) return `${t(level)} ${t(grade)}`;
  const v = grade || level || "";
  return v ? t(v) : "";
}

/** การ์ดโปรไฟล์: ตัวการ์ตูน (ไม่มีกรอบ) → ชื่อ → โรงเรียน · ระดับชั้น → รอบเยี่ยมชม (สีฟ้า)  */
export default async function ProfileHeader({ code, name, school, level, grade, slot, branch }: { code: string; name: string; school: string | null; level: string | null; grade: string | null; slot?: string | null; branch?: string | null }) {
  const t = await getT();
  const lv = gradeLabel(level, grade, t);
  return (
    <div className="card relative overflow-hidden p-4 md:p-5">
      <div className="relative flex items-center gap-3.5 md:gap-5">
        <div className="shrink-0"><CartoonAvatar seed={code} size={88} branch={branch} /></div>
        <div className="min-w-0 space-y-1">
          <h1 className="text-[1.25rem] font-extrabold leading-tight tracking-tight text-ink md:text-[1.75rem]">{name}</h1>
          {(school || lv) && <p className="text-[0.875rem] leading-snug text-body md:text-[1rem]">{[school, lv].filter(Boolean).join(" · ")}</p>}
          {slot && <p className="text-[0.875rem] font-bold leading-snug md:text-[1rem]" style={{ color: "var(--cyan)" }}>{t("รอบเยี่ยมชม")} {slot}</p>}
        </div>
      </div>
    </div>
  );
}
