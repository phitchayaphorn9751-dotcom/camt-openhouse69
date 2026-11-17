/**
 * สรุปความเห็นแบบข้อความ: จัดกลุ่มตามประเด็นที่คนพูดถึง แยกข้อเสนอแนะ/ปัญหาออกจากคำชม และตัดคำชมทั่วไป ("ดีมาก สนุกมาก") ออกจากรายการหลัก
 * ใช้การจับคำสำคัญภาษาไทย (ไม่ต้องใช้บริการภายนอก) เพิ่ม/แก้คำได้ที่ TOPICS
 */
type Topic = { key: string; label: string; words: string[] };

export const TOPICS: Topic[] = [
  { key: "food", label: "อาหาร / เครื่องดื่ม", words: ["อาหาร", "ข้าว", "น้ำดื่ม", "น้ำเปล่า", "น้ำหวาน", "ขนม", "เครื่องดื่ม", "กาแฟ", "หิว", "ร้านค้า", "โรงอาหาร", "คูปอง", "น้ำ"] },
  { key: "toilet", label: "ห้องน้ำ", words: ["ห้องน้ำ", "สุขา"] },
  { key: "sign", label: "ป้าย / แผนที่ / การนำทางในงาน", words: ["ป้าย", "แผนที่", "หาไม่เจอ", "หลง", "นำทาง", "บอกทาง", "ทางเข้า", "ทางออก", "จุดรวม", "หาไม่"] },
  { key: "queue", label: "คิว / ความแออัด", words: ["คิว", "รอนาน", "ต้องรอ", "รอคิว", "รอเป็น", "แน่น", "คนเยอะ", "คนมาก", "รถติด", "ติดขัด", "แออัด"] },
  { key: "weather", label: "อากาศ / ความร้อน / แอร์", words: ["ร้อน", "แอร์", "อากาศ", "ฝน", "แดด", "ร่ม", "อบอ้าว", "หนาว"] },
  { key: "sound", label: "เสียง / จอ / อุปกรณ์", words: ["เสียง", "ไมค์", "ไมโครโฟน", "หน้าจอ", "จอภาพ", "จอใหญ่", "จอแสดง", "จอ led", "ลำโพง", "ฟังไม่", "มองไม่เห็น", "โปรเจกเตอร์"] },
  { key: "schedule", label: "ตารางเวลา / ช่วงเวลา", words: ["ตารางเวลา", "ตาราง", "รอบ", "เวลา", "สั้น", "ล่าช้า", "ตรงเวลา"] },
  { key: "activity", label: "กิจกรรม / บูธ / สาขา", words: ["บูธ", "กิจกรรม", "เกม", "ฐานกิจกรรม", "นิทรรศการ", "ทดลอง", "เวิร์กช็อป", "workshop", "สาขา", "ห้องเรียน", "แล็บ", "ผลงาน"] },
  { key: "staff", label: "เจ้าหน้าที่ / รุ่นพี่ / อาจารย์", words: ["รุ่นพี่", "พี่ๆ", "พี่", "อาจารย์", "เจ้าหน้าที่", "staff", "ทีมงาน", "ต้อนรับ", "บริการ", "แนะนำ"] },
  { key: "system", label: "ลงทะเบียน / เช็คอิน / เว็บไซต์", words: ["ลงทะเบียน", "เช็คอิน", "qr", "เว็บ", "ระบบ", "ล็อกอิน", "google", "กูเกิล", "แบบประเมิน", "อินเทอร์เน็ต", "สัญญาณ", "wifi", "ไวไฟ"] },
  { key: "place", label: "สถานที่ / การเดินทาง / ที่จอดรถ", words: ["จอดรถ", "ที่จอด", "รถ", "เดินทาง", "สถานที่", "ที่นั่ง", "ทางเดิน", "แคบ", "ไกล", "รถบัส", "รถรับส่ง", "ที่พัก"] },
  { key: "info", label: "ข้อมูลเรียนต่อ / หลักสูตร", words: ["เรียนต่อ", "หลักสูตร", "ค่าเทอม", "ค่าเรียน", "ทุน", "tcas", "พอร์ต", "portfolio", "แนะแนว", "รายละเอียด", "ข้อมูล", "คณะ"] },
  { key: "gift", label: "ของที่ระลึก / รางวัล", words: ["ของที่ระลึก", "ของรางวัล", "ของแจก", "แจก", "รางวัล", "สติกเกอร์"] },
];

// คำที่บอกว่าเป็นข้อเสนอแนะ/ปัญหา (ไม่ใช่คำชมล้วน)
const IMPROVE = ["ควร", "อยากให้", "น่าจะ", "ขอให้", "ปรับปรุง", "เพิ่ม", "ไม่พอ", "ไม่ค่อย", "ไม่ชัด", "ไม่สะดวก", "ไม่มี", "ไม่เจอ", "ไม่เห็น", "ไม่ได้", "น้อย", "ช้า", "นาน", "แน่น", "ร้อน", "แย่", "สับสน", "ยาก", "แคบ", "ไกล", "เบา", "ดับ", "ขาด", "หมด", "ติดขัด", "ปัญหา", "ลำบาก", "ผิดหวัง", "เสียดาย"];

// คำชมทั่วไป: ถ้าตัดคำเหล่านี้ออกแล้วไม่เหลือเนื้อหา = คำชมทั่วไป
const PRAISE = ["ดีมาก", "ดีค่ะ", "ดีครับ", "ดีเยี่ยม", "เยี่ยมมาก", "เยี่ยม", "สุดยอด", "สนุกมาก", "สนุกค่ะ", "สนุกครับ", "สนุก", "ชอบมาก", "ชอบ", "ประทับใจ", "ขอบคุณ", "ขอบใจ", "ดีที่สุด", "ดี", "เก่ง", "เจ๋ง", "โอเค", "ok", "สวย", "น่ารัก", "ครับ", "ค่ะ", "คะ", "นะคะ", "นะครับ", "นะ", "จ้า", "จ้ะ", "มากๆ", "มาก", "ๆ", "งาน", "ทุกอย่าง", "ทั้งหมด", "เลย", "มากที่สุด", "ที่สุด", "good", "great", "nice", "best"];

export type Topical = { key: string; label: string; total: number; improve: number; examples: string[]; improveTexts: string[] };
export type FeedbackSummary = {
  total: number;
  generic: number; // คำชมทั่วไปที่ไม่มีสาระ
  useful: number; // ความเห็นที่มีสาระ
  topics: Topical[]; // เรียงจากประเด็นที่มีข้อเสนอแนะ/ปัญหาเยอะสุด
  other: string[]; // ความเห็นที่มีสาระแต่ไม่เข้าประเด็นใดเลย (ทั้งหมด)
  genericTexts: string[]; // คำชมทั่วไป
};

const clean = (s: string) => s.replace(/[\p{P}\p{S}\s\d]+/gu, " ").trim();

function isGeneric(text: string): boolean {
  let t = clean(text.toLowerCase());
  const words = [...PRAISE].sort((a, b) => b.length - a.length);
  for (const w of words) t = t.split(w).join(" ");
  return t.replace(/\s+/g, "").length < 4;
}

export function analyzeFeedback(raw: string[]): FeedbackSummary {
  const texts = raw.map((t) => t.trim()).filter(Boolean);
  const topics = new Map<string, Topical>();
  const other: string[] = [];
  const genericTexts: string[] = [];
  let generic = 0;

  for (const text of texts) {
    if (isGeneric(text)) { generic++; genericTexts.push(text); continue; }
    const low = text.toLowerCase();
    const isImprove = IMPROVE.some((w) => low.includes(w));
    let matched = false;
    for (const t of TOPICS) {
      // "ห้องน้ำ" มีคำว่า "น้ำ" อยู่ด้วย: ตัดออกก่อนตรวจหมวดอาหาร กันนับซ้ำผิดหมวด
      const hay = t.key === "food" ? low.split("ห้องน้ำ").join(" ") : low;
      if (!t.words.some((w) => hay.includes(w))) continue;
      matched = true;
      const cur = topics.get(t.key) ?? { key: t.key, label: t.label, total: 0, improve: 0, examples: [], improveTexts: [] };
      cur.total++;
      if (isImprove) { cur.improve++; cur.improveTexts.push(text); }
      cur.examples.push(text);
      topics.set(t.key, cur);
    }
    if (!matched) other.push(text);
  }

  // ทุกความเห็นของประเด็น (ไม่ซ้ำ) ข้อเสนอแนะ/ปัญหามาก่อน
  const list = [...topics.values()].map((t) => ({ ...t, examples: [...new Set(t.examples)].sort((a, b) => Number(IMPROVE.some((w) => b.toLowerCase().includes(w))) - Number(IMPROVE.some((w) => a.toLowerCase().includes(w)))) }));
  list.sort((a, b) => b.improve - a.improve || b.total - a.total);

  return { total: texts.length, generic, useful: texts.length - generic, topics: list, other: [...new Set(other)], genericTexts: [...new Set(genericTexts)] };
}
