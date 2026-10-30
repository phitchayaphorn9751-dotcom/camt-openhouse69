import CartoonAvatar from "./CartoonAvatar";

/** "ระดับชั้น" ที่อ่านง่าย: ม.5 / ป.6 / ปวช.2 แสดงตรง ๆ ส่วน "ปีที่ N" ต่อท้ายด้วยระดับ เช่น ปริญญาตรี ปีที่ 2 */
export function gradeLabel(level: string | null, grade: string | null): string {
  if (grade && level && /^ปี/.test(grade)) return `${level} ${grade}`;
  return grade || level || "";
}

/** หัวหน้าตั๋ว: ตัวการ์ตูน → ชื่อ → โรงเรียน → ระดับชั้น */
export default function ProfileHeader({ code, name, school, level, grade }: { code: string; name: string; school: string | null; level: string | null; grade: string | null }) {
  const lv = gradeLabel(level, grade);
  return (
    <div className="flex items-center gap-4 md:gap-6">
      <CartoonAvatar seed={code} size={104} />
      <div className="min-w-0">
        <h1 className="text-ink text-[1.5rem] font-extrabold leading-tight tracking-tight md:text-[2.25rem]">{name}</h1>
        {school && <p className="mt-0.5 text-[0.9375rem] leading-snug text-body md:text-[1.0625rem]">{school}</p>}
        {lv && <span className="mt-2 inline-block rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[0.8125rem] font-bold text-brand">{lv}</span>}
      </div>
    </div>
  );
}
