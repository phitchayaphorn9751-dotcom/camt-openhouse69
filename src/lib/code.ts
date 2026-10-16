import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // ตัดตัวที่สับสน 0/O 1/I
const PREFIX = "OH69-";

function secret() {
  const s = process.env.CODE_SECRET;
  if (!s) throw new Error("CODE_SECRET is not set");
  return s;
}

export function generateCode(): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return PREFIX + out;
}

export function signCode(code: string): string {
  return createHmac("sha256", secret()).update(code).digest("base64url").slice(0, 8);
}

/** เนื้อหาที่ใส่ใน QR: รหัส + ลายเซ็น */
export function qrPayload(code: string): string {
  return `${code}.${signCode(code)}`;
}

/** ตรวจเนื้อหาจาก QR คืนค่า code ถ้าลายเซ็นถูกต้อง */
export function verifyPayload(payload: string): string | null {
  const [code, sig] = payload.trim().split(".");
  if (!code || !sig || !code.startsWith(PREFIX)) return null;
  const expected = Buffer.from(signCode(code));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return code;
}

/**
 * ตั๋วแลกของรางวัล: QR คนละชุดกับตั๋วเข้างาน (ลายเซ็นคนละโดเมน) เพื่อกันนำไปใช้สลับกัน
 * รูปแบบ "RW:รหัส.ลายเซ็น"
 */
export function rewardPayload(code: string): string {
  const sig = createHmac("sha256", secret()).update(`reward:${code}`).digest("base64url").slice(0, 8);
  return `RW:${code}.${sig}`;
}

export function verifyReward(payload: string): string | null {
  const t = payload.trim();
  if (!t.startsWith("RW:")) return null;
  const [code, sig] = t.slice(3).split(".");
  if (!code || !sig || !code.startsWith(PREFIX)) return null;
  const expected = Buffer.from(rewardPayload(code).split(".")[1]);
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return code;
}
