// ค่าคงที่/ชนิดข้อมูลของตารางภาพรวม (ใช้ร่วมฝั่งเบราว์เซอร์ได้ — ห้าม import db ที่นี่)
export const OVERVIEW_DAYS = ["2026-11-12", "2026-11-13"] as const;
export type SegKey = "all" | "adv" | "walkin" | "dev" | "rbx";
export const SEGMENTS: { key: SegKey; label: string }[] = [
  { key: "all", label: "รวมทั้งหมด" },
  { key: "adv", label: "สมัครล่วงหน้า" },
  { key: "walkin", label: "สมัครหน้างาน" },
  { key: "dev", label: "สมัครจากสำนักพัฒ" },
  { key: "rbx", label: "Roblox" },
];
export type OvCell = { reg: number; in: number; clinic: number; clinicIssued: number; survey: number; reward: number };
/** กลุ่ม → วัน (หรือ "sum" = รวมสองวัน) → ตัวเลข */
export type Overview = Record<SegKey, Record<string, OvCell>>;

