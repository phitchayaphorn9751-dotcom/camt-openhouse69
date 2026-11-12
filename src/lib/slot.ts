/** รอบเวลาเยี่ยมชมจาก Google Form เช่น "วันที่ 12 พ.ย. 2569 (รอบเวลา 11.00 น.)" */
const ABBR = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const FULL = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const p2 = (n: number) => String(n).padStart(2, "0");

/** แปลงข้อความรอบเวลาเป็นคีย์สำหรับจัดกลุ่ม/เรียง เช่น "2026-11-12 11:00" (ปี ค.ศ.) คืน null ถ้าอ่านไม่ได้ */
export function slotKey(label: string): string | null {
  const t = label.trim();
  const d = t.match(/(\d{1,2})\s*([ก-๙][ก-๙.]*)\s*(\d{4})/);
  const times = [...t.matchAll(/(\d{1,2})[.:](\d{2})/g)];
  if (!d || times.length === 0) return null;
  const word = d[2];
  let m = ABBR.indexOf(word);
  if (m < 0) m = FULL.indexOf(word);
  if (m < 0) return null;
  let y = Number(d[3]);
  if (y > 2400) y -= 543;
  const tm = times[times.length - 1];
  return `${y}-${p2(m + 1)}-${p2(Number(d[1]))} ${p2(Number(tm[1]))}:${tm[2]}`;
}

/** ข้อความสั้นสำหรับแสดงผล เช่น "12 พ.ย. 2569 · 11:00 น." (อ่านไม่ได้ = ข้อความเดิม) */
const EN_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function slotDisplay(label: string | null | undefined, key?: string | null, lang: "th" | "en" = "th"): string {
  if (!label) return "";
  const k = key ?? slotKey(label);
  if (!k) return label;
  const [date, time] = k.split(" ");
  const [y, mo, da] = date.split("-").map(Number);
  return lang === "en" ? `${da} ${EN_ABBR[mo - 1]} ${y} · ${time}` : `${da} ${ABBR[mo - 1]} ${y + 543} · ${time} น.`;
}

/** รอบเวลาเยี่ยมชมที่เปิดให้เลือก (ตรงกับฟอร์มรับสมัคร) */
export const SLOT_OPTIONS = [
  "วันที่ 12 พ.ย. 2569 (รอบเวลา 11.00 น.)",
  "วันที่ 12 พ.ย. 2569 (รอบเวลา 13.00 น.)",
  "วันที่ 12 พ.ย. 2569 (รอบเวลา 14.00 น.)",
  "วันที่ 12 พ.ย. 2569 (รอบเวลา 15.00 น.)",
  "วันที่ 13 พ.ย. 2569 (รอบเวลา 10.00 น.)",
  "วันที่ 13 พ.ย. 2569 (รอบเวลา 11.00 น.)",
  "วันที่ 13 พ.ย. 2569 (รอบเวลา 13.00 น.)",
  "วันที่ 13 พ.ย. 2569 (รอบเวลา 14.00 น.)",
];

/** ช่วงของวันตามเวลาที่เช็คอินจริง (เวลาไทย): ก่อน 12:00 = เช้า นอกนั้น = บ่าย */
export function dayPeriod(iso: string): "เช้า" | "บ่าย" {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Bangkok" }).format(new Date(iso)));
  return h < 12 ? "เช้า" : "บ่าย";
}

/**
 * จัดกลุ่มผู้เข้าร่วมตามรอบ: มีรอบพร้อมเวลา = คีย์ "YYYY-MM-DD HH:mm" · มีแต่วัน (เช่น "12 พ.ย. 2569") = คีย์วัน "YYYY-MM-DD" · ไม่มี = "none"
 */
export function slotBucket(slot?: string | null, key?: string | null): string {
  if (key) return key;
  if (!slot) return "none";
  const d = slot.trim().match(/(\d{1,2})\s*([ก-๙][ก-๙.]*)\s*(\d{4})/);
  if (!d) return "none";
  let m = ABBR.indexOf(d[2]);
  if (m < 0) m = FULL.indexOf(d[2]);
  if (m < 0) return "none";
  let y = Number(d[3]);
  if (y > 2400) y -= 543;
  return `${y}-${p2(m + 1)}-${p2(Number(d[1]))}`;
}
/** ชื่อแสดงของคีย์รอบ: "12 พ.ย. · 11:00 น." / "12 พ.ย. (ไม่ระบุเวลา)" / "ไม่ระบุรอบ" */
export function bucketLabel(key: string): string {
  if (key === "none") return "ไม่ระบุรอบ";
  const [date, time] = key.split(" ");
  const [, mo, da] = date.split("-").map(Number);
  return time ? `${da} ${ABBR[mo - 1]} · ${time} น.` : `${da} ${ABBR[mo - 1]} (ไม่ระบุเวลา)`;
}
