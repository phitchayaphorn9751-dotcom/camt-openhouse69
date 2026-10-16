import schools from "@/lib/data/thai-schools.json";

/** รายชื่อจังหวัดจากฐานข้อมูลโรงเรียน (เรียงตามตัวอักษรไทย) */
export const PROVINCES: string[] = [...new Set((schools as { p: string }[]).map((s) => s.p).filter(Boolean))].sort((a, b) =>
  a.localeCompare(b, "th"),
);
