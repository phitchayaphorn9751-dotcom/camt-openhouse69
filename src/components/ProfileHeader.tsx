import CartoonAvatar from "./CartoonAvatar";

/** "ระดับชั้น" ที่อ่านง่าย: ม.5 / ป.6 / ปวช.2 แสดงตรง ๆ ส่วน "ปีที่ N" ต่อท้ายด้วยระดับ เช่น ปริญญาตรี ปีที่ 2 */
export function gradeLabel(level: string | null, grade: string | null): string {
  if (grade && level && /^ปี/.test(grade)) return `${level} ${grade}`;
  return grade || level || "";
}

/** การ์ดโปรไฟล์: ตัวการ์ตูน → ชื่อ → โรงเรียน · ระดับชั้น (บรรทัดเดียวกัน) + รหัสผู้เข้าร่วม */
export default function ProfileHeader({ code, name, school, level, grade }: { code: string; name: string; school: string | null; level: string | null; grade: string | null }) {
  const lv = gradeLabel(level, grade);
  return (
    <div className="card relative overflow-hidden p-4 md:p-5">
      <div className="relative flex items-center gap-3.5 md:gap-5">
        <div className="relative shrink-0">
          <div className="grid place-items-center overflow-hidden rounded-2xl bg-white/5 p-1.5"><CartoonAvatar seed={code} size={72} /></div>
          <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-surface bg-[#5df591]" />
        </div>
        <div className="min-w-0 space-y-1">
          <span className="chip-cyan inline-block">ID · {code}</span>
          <h1 className="text-[1.25rem] font-extrabold leading-tight tracking-tight text-ink md:text-[1.75rem]">{name}</h1>
          {(school || lv) && <p className="text-[0.875rem] leading-snug text-body md:text-[1rem]">{[school, lv].filter(Boolean).join(" · ")}</p>}
        </div>
      </div>
    </div>
  );
}
