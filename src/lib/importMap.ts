/** จับคู่หัวคอลัมน์ของ Google Form กับฟิลด์ของระบบโดยอัตโนมัติ */
export type FieldKey = "name" | "lastName" | "email" | "phone" | "province" | "school" | "level" | "grade" | "slot" | "group";
export const FIELDS: { key: FieldKey; label: string; required?: boolean; kw: string[]; not?: string[] }[] = [
  { key: "name", label: "ชื่อ", required: true, kw: ["ชื่อ-นามสกุล", "ชื่อ นามสกุล", "ชื่อ-สกุล", "full name", "fullname", "ชื่อจริง", "ชื่อ", "name"], not: ["เล่น", "โรงเรียน", "school", "nick", "สถาบัน"] },
  { key: "lastName", label: "นามสกุล (ถ้าแยกช่อง)", kw: ["นามสกุล", "last name", "lastname", "surname"], not: ["ชื่อ-นามสกุล", "ชื่อ นามสกุล"] },
  { key: "email", label: "อีเมล", required: true, kw: ["อีเมล", "email", "e-mail", "gmail"] },
  { key: "phone", label: "เบอร์โทร", kw: ["เบอร์", "โทร", "phone", "tel", "mobile"] },
  { key: "province", label: "จังหวัดของโรงเรียน", kw: ["จังหวัด", "province"] },
  { key: "school", label: "โรงเรียน / สถาบัน", kw: ["โรงเรียน", "สถาบัน", "school", "institution"], not: ["จังหวัด", "province"] },
  { key: "level", label: "ระดับการศึกษา", kw: ["ระดับ", "level"] },
  { key: "grade", label: "ชั้น / ปี", kw: ["ชั้น", "grade", "ปี"] },
  { key: "slot", label: "รอบเวลาเยี่ยมชม", kw: ["รอบ", "เวลาเยี่ยม", "เยี่ยมชม", "slot", "visit"] },
  { key: "group", label: "กลุ่ม (ถ้าไฟล์มีคอลัมน์ระบุกลุ่ม)", kw: ["กลุ่ม", "group", "ประเภทผู้", "ประเภท"] },
];
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function detect(headers: string[]): Record<FieldKey, number> {
  const used = new Set<number>();
  const out = {} as Record<FieldKey, number>;
  const low = headers.map((h) => h.toLowerCase());
  for (const f of FIELDS) {
    let hit = -1;
    for (const k of f.kw) {
      hit = low.findIndex((h, i) => !used.has(i) && h.includes(k) && !(f.not ?? []).some((n) => h.includes(n)));
      if (hit >= 0) break;
    }
    out[f.key] = hit;
    if (hit >= 0) used.add(hit);
  }
  return out;
}

