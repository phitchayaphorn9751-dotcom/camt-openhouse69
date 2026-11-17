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
// "ยาก" ตรวจแยก (ต้องไม่ใช่ส่วนของ "อยาก") — ดู isImprove
const IMPROVE = ["ควร", "อยากให้", "น่าจะ", "ขอให้", "ปรับปรุง", "เพิ่ม", "ไม่พอ", "ไม่ค่อย", "ไม่ชัด", "ไม่สะดวก", "ไม่มี", "ไม่เจอ", "ไม่เห็น", "ไม่ได้", "น้อย", "ช้า", "นาน", "แน่น", "ร้อน", "แย่", "สับสน", "แคบ", "ไกล", "เบา", "ดับ", "ขาด", "หมด", "ติดขัด", "ปัญหา", "ลำบาก", "ผิดหวัง", "เสียดาย"];

// วลีที่มีคำเตือนซ่อนอยู่แต่ไม่ใช่ปัญหา (เช่น "สนุกสนาน" มี "นาน", "เล็กน้อย" มี "น้อย", "ชอบหมด" มี "หมด")
const BENIGN = /สนุกสนาน|เล็กน้อย|มานาน|(?:ชอบ|ดี|ประทับใจ|ถูกใจ|รัก|สนุก|ชื่นชอบ)หมด|เพิ่มขึ้น|เพิ่มเติม|ศึกษาเพิ่ม|น่าจะได้ใช้|ไม่มีเหตุผล/g;
const isImprove = (raw: string) => { const low = raw.replace(BENIGN, " "); return IMPROVE.some((w) => low.includes(w)) || /(?<!อ)ยาก/.test(low); };
// ตอบว่า "ไม่มี" (ไม่มีข้อเสนอ) เช่น "ไม่มี" "ไม่มีค่ะ" "ไม่มี สนุกมาก" — ต่างจาก "ไม่มีที่นั่ง" ที่เป็นปัญหา
const NONE_RE = /^ไม่มี(?:ค่ะ|ครับ|คับ|คะ|ค่า+|น้า+|นะ|จ้า)*(?:\s+|$)/;

// คำชมทั่วไป: ถ้าตัดคำเหล่านี้ออกแล้วไม่เหลือเนื้อหา = คำชมทั่วไป
const PRAISE = ["ดีมาก", "ดีค่ะ", "ดีครับ", "ดีเยี่ยม", "เยี่ยมมาก", "เยี่ยม", "สุดยอด", "สนุกมาก", "สนุกค่ะ", "สนุกครับ", "สนุก", "ชอบมาก", "ชอบ", "ประทับใจ", "ขอบคุณ", "ขอบใจ", "ดีที่สุด", "ดี", "เก่ง", "เจ๋ง", "โอเค", "ok", "สวย", "น่ารัก", "ครับ", "ค่ะ", "คะ", "นะคะ", "นะครับ", "นะ", "จ้า", "จ้ะ", "มากๆ", "มาก", "ๆ", "งาน", "ทุกอย่าง", "ทั้งหมด", "เลย", "มากที่สุด", "ที่สุด", "good", "great", "nice", "best"];

export type Topical = { key: string; label: string; total: number; improve: number; examples: string[]; improveTexts: string[] };
export type FeedbackSummary = {
  total: number;
  none: number; // ตอบว่า "ไม่มี" (ไม่มีข้อเสนอแนะ)
  generic: number; // คำชมทั่วไปที่ไม่มีสาระ
  useful: number; // ความเห็นที่มีสาระ
  topics: Topical[]; // เรียงจากประเด็นที่มีข้อเสนอแนะ/ปัญหาเยอะสุด
  other: string[]; // ความเห็นที่มีสาระแต่ไม่เข้าประเด็นใดเลย (ทั้งหมด)
  genericTexts: string[]; // คำชมทั่วไป
  problems: { text: string; topics: string[] }[]; // ปัญหา/ควรปรับปรุง (ความเห็นละหนึ่งรายการ)
  praises: string[]; // ชื่นชมและความเห็นอื่นที่ไม่ใช่ปัญหา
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
  const problems: { text: string; topics: string[] }[] = [];
  const praises: string[] = [];
  let generic = 0, none = 0;

  for (const rawText of texts) {
    let text = rawText;
    const m = text.match(NONE_RE);
    if (m) { text = text.slice(m[0].length).trim(); if (!text) { none++; continue; } }
    if (isGeneric(text)) { generic++; genericTexts.push(text); praises.push(text); continue; }
    const low = text.toLowerCase();
    const improve = isImprove(low);
    let matched = false;
    const hit: string[] = [];
    for (const t of TOPICS) {
      // "ห้องน้ำ" มีคำว่า "น้ำ" อยู่ด้วย: ตัดออกก่อนตรวจหมวดอาหาร กันนับซ้ำผิดหมวด
      const hay = t.key === "food" ? low.split("ห้องน้ำ").join(" ") : low;
      if (!t.words.some((w) => hay.includes(w))) continue;
      matched = true;
      hit.push(t.label);
      const cur = topics.get(t.key) ?? { key: t.key, label: t.label, total: 0, improve: 0, examples: [], improveTexts: [] };
      cur.total++;
      if (improve) { cur.improve++; cur.improveTexts.push(text); }
      cur.examples.push(text);
      topics.set(t.key, cur);
    }
    if (!matched) other.push(text);
    if (improve) problems.push({ text, topics: hit }); else praises.push(text);
  }

  // ทุกความเห็นของประเด็น (ไม่ซ้ำ) ข้อเสนอแนะ/ปัญหามาก่อน
  const list = [...topics.values()].map((t) => ({ ...t, examples: [...new Set(t.examples)].sort((a, b) => Number(isImprove(b.toLowerCase())) - Number(isImprove(a.toLowerCase()))) }));
  list.sort((a, b) => b.improve - a.improve || b.total - a.total);

  return { total: texts.length, none, generic, useful: texts.length - generic - none, topics: list, other: [...new Set(other)], genericTexts: [...new Set(genericTexts)], problems, praises: [...new Set(praises)] };
}

// คำเชื่อม/คำลงท้ายที่ไม่บอกประเด็น (ใช้ตอนสรุปเป็นคำ)
const STOP = new Set(["ที่", "มี", "ให้", "และ", "ของ", "ได้", "ไป", "มา", "เป็น", "ก็", "ใน", "จะ", "ว่า", "ด้วย", "อยาก", "ค่ะ", "ครับ", "คับ", "คะ", "นะ", "จ้า", "เลย", "แต่", "หรือ", "กับ", "จาก", "ไม่", "การ", "ความ", "ทำ", "แล้ว", "อีก", "ๆ", "นี้", "นั้น", "ให", "แบบ", "อย่าง", "ทุก", "คือ", "ถึง", "แค่", "จริง", "ขอ", "หน่อย", "นิด", "ก่อน", "ตอน", "เรา", "ผม", "หนู", "เพราะ", "ค่า", "น้า", "ที", "ซึ่ง", "ทั้ง", "ยัง", "เอา", "ไว้", "อยู่", "ต้อง", "คน", "ก", "ใช่", "มาก", "น่า", "กก", "ใจ", "กว่า", "มากกว่า", "ช่าง", "แต่ละ", "เกิน", "เยอะ", "ที่สุด", "ๆ"]);

/** คำที่พูดถึงบ่อยในกลุ่มความเห็น (นับจำนวนความเห็นที่มีคำนั้น) ใช้ตัดคำภาษาไทยของ Intl.Segmenter */
export function topWords(texts: string[], max = 10, min = 1): { word: string; n: number }[] {
  const seg = new Intl.Segmenter("th", { granularity: "word" });
  const count = new Map<string, number>();
  for (const t of texts) {
    const seen = new Set<string>();
    for (const s of seg.segment(t.toLowerCase())) {
      const w = s.segment.trim().replace(/ๆ+$/g, "");
      if (!s.isWordLike || w.length < 2 || STOP.has(w) || /^\d+$/.test(w)) continue;
      seen.add(w);
    }
    for (const w of seen) count.set(w, (count.get(w) ?? 0) + 1);
  }
  return [...count.entries()].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, max).map(([word, n]) => ({ word, n }));
}
