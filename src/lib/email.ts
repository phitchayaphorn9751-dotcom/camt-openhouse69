/** ทำอีเมลให้เป็นรูปมาตรฐานเพื่อจับคู่: Gmail ไม่สนจุดและ +tag ในชื่อผู้ใช้ */
export function emailKey(email: string): string {
  const [local = "", domain = ""] = email.trim().toLowerCase().split("@");
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.split("+")[0].replace(/\./g, "")}@gmail.com`;
  }
  return `${local}@${domain}`;
}

/** ชื่อแบบมาตรฐานไว้เทียบ: ตัดช่องว่างซ้ำ ไม่สนตัวพิมพ์ */
export const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** ตัวระบุ "คน" = อีเมล + ชื่อ (อีเมลเดียวกันใช้ได้หลายคนถ้าชื่อต่างกัน) */
export const personKey = (email: string, name: string) => `${emailKey(email)}|${nameKey(name)}`;
