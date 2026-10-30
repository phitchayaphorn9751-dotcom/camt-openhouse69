/**
 * แคชสั้น ๆ ในหน่วยความจำของเซิร์ฟเวอร์: ค่าที่แทบไม่เปลี่ยน (ตั้งค่า/แบบประเมิน/จำนวนคิวรวม) ไม่ต้องยิงฐานข้อมูลทุกคำขอ
 * ทุกคำขอที่เปิดหน้าพร้อมกันจะใช้ผลเดียวกัน (รวมคำขอที่กำลังรอผลเข้าด้วยกัน) จึงลดจำนวน query และเวลารอได้มาก
 */
const store = new Map<string, { at: number; v?: unknown; p?: Promise<unknown> }>();

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return (hit.p ?? hit.v) as T;
  const p = load();
  store.set(key, { at: Date.now(), p });
  try {
    const v = await p;
    store.set(key, { at: Date.now(), v });
    return v;
  } catch (e) {
    store.delete(key);
    throw e;
  }
}

/** ล้างแคช (เรียกหลังบันทึกการตั้งค่า เพื่อให้เห็นผลทันทีในเครื่องเซิร์ฟเวอร์เดียวกัน) */
export function bust(prefix: string) {
  for (const k of store.keys()) if (k.startsWith(prefix)) store.delete(k);
}
